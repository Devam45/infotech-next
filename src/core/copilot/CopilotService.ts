/**
 * CopilotService — proposals, approval and execution for the owner copilot
 * (ADR-012: human in the loop).
 *
 *   propose()  validates the agent's arguments, snapshots the current
 *              state ("before"), stores a proposal and returns a card with
 *              a field-by-field diff. Nothing changes yet.
 *   approve()  atomically claims the proposal (a second click or a replay
 *              cannot execute it twice), executes it through the normal
 *              services (so products are re-embedded, FAQs re-indexed, …),
 *              and writes an audit entry with before/after.
 *   reject()   marks it rejected, audited too.
 */

import { z } from "zod";
import type {
  CopilotAction,
  CopilotActionKind,
  IAuditLog,
  ICopilotActionRepository,
} from "@/ports/ICopilot";
import type {
  ICategoryRepository,
  IFaqRepository,
  ILeadRepository,
  IProductRepository,
  ITicketRepository,
} from "@/ports/IRepository";
import type { Product, ProductInput } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { logger } from "@/lib/logger";

// ============================================================================
// PAYLOAD SCHEMAS (what the agent may propose)
// ============================================================================

const price = z.number().int().nonnegative().max(10_000_000);

export const ProductCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    brand: z.string().trim().max(100).nullish(),
    model: z.string().trim().max(100).nullish(),
    category_slug: z.string().trim().max(60).nullish(),
    condition: z.enum(["new", "refurbished"]).default("new"),
    price_min: price.nullish(),
    price_max: price.nullish(),
    quantity: z.number().int().nonnegative().max(100_000).default(1),
    description: z.string().trim().max(2000).nullish(),
    specs: z.record(z.string().max(60), z.string().max(200)).default({}),
    is_featured: z.boolean().default(false),
  })
  .refine((d) => d.price_min == null || d.price_max == null || d.price_min <= d.price_max, {
    message: "price_min must be ≤ price_max",
  });

export const ProductUpdateSchema = z.object({
  product_id: z.string().uuid(),
  changes: z
    .object({
      name: z.string().trim().min(2).max(200).optional(),
      price_min: price.nullable().optional(),
      price_max: price.nullable().optional(),
      quantity: z.number().int().nonnegative().max(100_000).optional(),
      is_active: z.boolean().optional(),
      is_featured: z.boolean().optional(),
      description: z.string().trim().max(2000).nullable().optional(),
    })
    .refine((c) => Object.keys(c).length > 0, { message: "no changes" }),
});

export const LeadStatusSchema = z.object({
  lead_id: z.string().uuid(),
  status: z.enum(["new", "contacted", "qualified", "lost", "won"]),
  note: z.string().trim().max(1000).optional(),
});

export const TicketStatusSchema = z.object({
  ticket_id: z.string().uuid(),
  status: z.enum(["new", "in_progress", "completed", "cancelled"]),
  note: z.string().trim().max(1000).optional(),
});

export const FaqCreateSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(3000),
  category: z.enum(FAQ_CATEGORY_IDS as unknown as [string, ...string[]]),
});

const SCHEMAS = {
  product_create: ProductCreateSchema,
  product_update: ProductUpdateSchema,
  lead_status: LeadStatusSchema,
  ticket_status: TicketStatusSchema,
  faq_create: FaqCreateSchema,
} satisfies Record<CopilotActionKind, z.ZodTypeAny>;

// ============================================================================
// VIEWS
// ============================================================================

export interface FieldChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface ProposalView {
  proposed: true;
  actionId: string;
  kind: CopilotActionKind;
  summary: string;
  changes: FieldChange[];
}

export type ProposalOutcome = ProposalView | { proposed: false; error: string };

export type DecisionOutcome =
  | { ok: true; status: "approved" | "rejected"; result?: Record<string, unknown> }
  | { ok: false; reason: "not_found" | "already_decided" | "failed"; error?: string };

export interface CopilotDeps {
  actions: ICopilotActionRepository;
  audit: IAuditLog;
  products: IProductRepository;
  categories: ICategoryRepository;
  leads: ILeadRepository;
  tickets: ITicketRepository;
  faqs: IFaqRepository;
  /** ProductService.saveProduct — persists and re-embeds for search. */
  saveProduct: (input: ProductInput, id?: string) => Promise<{ product: Product }>;
  /** Called after an FAQ change (re-index knowledge, clear answer cache). */
  onFaqChanged?: (faqId: string) => Promise<void>;
}

function changesOf(before: Record<string, unknown>, after: Record<string, unknown>): FieldChange[] {
  return Object.keys(after)
    .filter((k) => JSON.stringify(before[k] ?? null) !== JSON.stringify(after[k] ?? null))
    .map((field) => ({ field, from: before[field] ?? null, to: after[field] ?? null }));
}

function productTitleOf(p: { brand?: string | null; name: string }): string {
  return p.brand && !p.name.toLowerCase().startsWith(p.brand.toLowerCase())
    ? `${p.brand} ${p.name}`
    : p.name;
}

/** Rebuild the approval card for a stored proposal (pending list). */
export function viewOfAction(action: CopilotAction): ProposalView {
  const args = (action.payload.args ?? {}) as Record<string, unknown>;
  const before = (action.payload.before ?? {}) as Record<string, unknown>;
  let after: Record<string, unknown>;
  switch (action.kind) {
    case "product_update":
      after = (args.changes ?? {}) as Record<string, unknown>;
      break;
    case "lead_status":
    case "ticket_status":
      after = { status: args.status, ...(args.note ? { owner_notes: args.note } : {}) };
      break;
    default:
      after = args;
  }
  return {
    proposed: true,
    actionId: action.id,
    kind: action.kind,
    summary: action.summary,
    changes: changesOf(before, after),
  };
}

// ============================================================================
// SERVICE
// ============================================================================

export class CopilotService {
  constructor(private readonly deps: CopilotDeps) {}

  async propose(
    kind: CopilotActionKind,
    rawArgs: unknown,
    actor: string,
  ): Promise<ProposalOutcome> {
    const parsed = SCHEMAS[kind].safeParse(rawArgs);
    if (!parsed.success) {
      return { proposed: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
    }
    try {
      const plan = await this.plan(kind, parsed.data as Record<string, unknown>);
      if ("error" in plan) return { proposed: false, error: plan.error };
      const action = await this.deps.actions.create({
        actor,
        kind,
        summary: plan.summary.slice(0, 500),
        payload: { args: parsed.data, before: plan.before },
      });
      return {
        proposed: true,
        actionId: action.id,
        kind,
        summary: action.summary,
        changes: plan.changes,
      };
    } catch (err) {
      logger.error("copilot proposal failed", {
        kind,
        err: err instanceof Error ? err.message : String(err),
      });
      return { proposed: false, error: "could_not_create_proposal" };
    }
  }

  async approve(id: string, actor: string): Promise<DecisionOutcome> {
    const existing = await this.deps.actions.findById(id);
    if (!existing) return { ok: false, reason: "not_found" };
    const claimed = await this.deps.actions.claimForApproval(id, actor);
    if (!claimed) return { ok: false, reason: "already_decided" };

    try {
      const { result, entityType, entityId, before, after, action } = await this.execute(claimed);
      await this.deps.actions.complete(id, { status: "approved", result });
      await this.deps.audit.record({
        actor,
        source: "copilot",
        action,
        entity_type: entityType,
        entity_id: entityId,
        before,
        after,
        copilot_action_id: id,
      });
      return { ok: true, status: "approved", result };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.deps.actions.complete(id, { status: "failed", error: message.slice(0, 1000) });
      logger.error("copilot execution failed", { id, kind: claimed.kind, err: message });
      return { ok: false, reason: "failed", error: message };
    }
  }

  async reject(id: string, actor: string): Promise<DecisionOutcome> {
    const rejected = await this.deps.actions.reject(id, actor);
    if (!rejected) {
      const existing = await this.deps.actions.findById(id);
      return { ok: false, reason: existing ? "already_decided" : "not_found" };
    }
    await this.deps.audit.record({
      actor,
      source: "copilot",
      action: "copilot.reject",
      entity_type: "copilot_action",
      entity_id: id,
      before: { kind: rejected.kind, summary: rejected.summary },
      copilot_action_id: id,
    });
    return { ok: true, status: "rejected" };
  }

  // --------------------------------------------------------------------------

  private async plan(
    kind: CopilotActionKind,
    args: Record<string, unknown>,
  ): Promise<
    | { summary: string; before: Record<string, unknown> | null; changes: FieldChange[] }
    | { error: string }
  > {
    switch (kind) {
      case "product_create": {
        const a = args as z.infer<typeof ProductCreateSchema>;
        if (a.category_slug && !(await this.categoryId(a.category_slug))) {
          return { error: `unknown category "${a.category_slug}"` };
        }
        const after = { ...a } as Record<string, unknown>;
        return {
          summary: `Add product: ${productTitleOf(a)}`,
          before: null,
          changes: changesOf({}, after),
        };
      }
      case "product_update": {
        const a = args as z.infer<typeof ProductUpdateSchema>;
        const product = await this.deps.products.findById(a.product_id);
        if (!product) return { error: "product not found" };
        const before = Object.fromEntries(
          Object.keys(a.changes).map((k) => [
            k,
            (product as unknown as Record<string, unknown>)[k],
          ]),
        );
        const changes = changesOf(before, a.changes as Record<string, unknown>);
        if (changes.length === 0) return { error: "nothing would change" };
        return { summary: `Update ${productTitleOf(product)}`, before, changes };
      }
      case "lead_status": {
        const a = args as z.infer<typeof LeadStatusSchema>;
        const lead = await this.deps.leads.findById(a.lead_id);
        if (!lead) return { error: "lead not found" };
        const before = { status: lead.status, owner_notes: lead.owner_notes };
        const after = { status: a.status, ...(a.note ? { owner_notes: a.note } : {}) };
        return {
          summary: `Lead ${lead.customer_name}: ${lead.status} → ${a.status}`,
          before,
          changes: changesOf(before, after),
        };
      }
      case "ticket_status": {
        const a = args as z.infer<typeof TicketStatusSchema>;
        const ticket = await this.deps.tickets.findById(a.ticket_id);
        if (!ticket) return { error: "ticket not found" };
        const before = { status: ticket.status, owner_notes: ticket.owner_notes };
        const after = { status: a.status, ...(a.note ? { owner_notes: a.note } : {}) };
        return {
          summary: `Ticket ${ticket.customer_name} (${ticket.device_type}): ${ticket.status} → ${a.status}`,
          before,
          changes: changesOf(before, after),
        };
      }
      case "faq_create": {
        const a = args as z.infer<typeof FaqCreateSchema>;
        return {
          summary: `Add FAQ: ${a.question}`,
          before: null,
          changes: changesOf({}, a as Record<string, unknown>),
        };
      }
    }
  }

  private async execute(action: CopilotAction): Promise<{
    result: Record<string, unknown>;
    entityType: string;
    entityId: string | null;
    before: unknown;
    after: unknown;
    action: string;
  }> {
    const args = (action.payload.args ?? {}) as Record<string, unknown>;
    switch (action.kind) {
      case "product_create": {
        const a = ProductCreateSchema.parse(args);
        const input: ProductInput = {
          category_id: a.category_slug ? await this.categoryId(a.category_slug) : null,
          name: a.name,
          brand: a.brand ?? null,
          model: a.model ?? null,
          specs: a.specs,
          description: a.description ?? null,
          price_min: a.price_min ?? null,
          price_max: a.price_max ?? null,
          quantity: a.quantity,
          condition: a.condition,
          is_featured: a.is_featured,
          is_active: true,
          embedding_text: null,
        };
        const { product } = await this.deps.saveProduct(input);
        return {
          result: { productId: product.id },
          entityType: "product",
          entityId: product.id,
          before: null,
          after: input,
          action: "product.create",
        };
      }
      case "product_update": {
        const a = ProductUpdateSchema.parse(args);
        const current = await this.deps.products.findById(a.product_id);
        if (!current) throw new Error("product no longer exists");
        const { id: _id, created_at: _c, updated_at: _u, ...rest } = current;
        const merged: ProductInput = { ...rest, ...a.changes } as ProductInput;
        if (
          merged.price_min != null &&
          merged.price_max != null &&
          merged.price_min > merged.price_max
        ) {
          throw new Error("price_min would exceed price_max");
        }
        await this.deps.saveProduct(merged, a.product_id);
        const before = Object.fromEntries(
          Object.keys(a.changes).map((k) => [
            k,
            (current as unknown as Record<string, unknown>)[k],
          ]),
        );
        return {
          result: { productId: a.product_id },
          entityType: "product",
          entityId: a.product_id,
          before,
          after: a.changes,
          action: "product.update",
        };
      }
      case "lead_status": {
        const a = LeadStatusSchema.parse(args);
        const lead = await this.deps.leads.findById(a.lead_id);
        if (!lead) throw new Error("lead no longer exists");
        const patch = { status: a.status, ...(a.note ? { owner_notes: a.note } : {}) };
        await this.deps.leads.update(a.lead_id, patch);
        return {
          result: { leadId: a.lead_id },
          entityType: "lead",
          entityId: a.lead_id,
          before: { status: lead.status, owner_notes: lead.owner_notes },
          after: patch,
          action: "lead.status",
        };
      }
      case "ticket_status": {
        const a = TicketStatusSchema.parse(args);
        const ticket = await this.deps.tickets.findById(a.ticket_id);
        if (!ticket) throw new Error("ticket no longer exists");
        const patch = { status: a.status, ...(a.note ? { owner_notes: a.note } : {}) };
        await this.deps.tickets.update(a.ticket_id, patch);
        return {
          result: { ticketId: a.ticket_id },
          entityType: "ticket",
          entityId: a.ticket_id,
          before: { status: ticket.status, owner_notes: ticket.owner_notes },
          after: patch,
          action: "ticket.status",
        };
      }
      case "faq_create": {
        const a = FaqCreateSchema.parse(args);
        const category = a.category as (typeof FAQ_CATEGORY_IDS)[number];
        const sortOrder = (await this.deps.faqs.getMaxSortOrderInCategory(category)) + 1;
        const faq = await this.deps.faqs.create({
          question: a.question,
          answer: a.answer,
          category,
          sort_order: sortOrder,
          is_published: true,
        });
        await this.deps.onFaqChanged?.(faq.id);
        return {
          result: { faqId: faq.id },
          entityType: "faq",
          entityId: faq.id,
          before: null,
          after: a,
          action: "faq.create",
        };
      }
    }
  }

  private async categoryId(slug: string): Promise<string | null> {
    const categories = await this.deps.categories.findAllActive();
    return categories.find((c) => c.slug === slug)?.id ?? null;
  }
}
