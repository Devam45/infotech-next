/**
 * Owner copilot agent: the shop owner types (or speaks) what changed —
 * "HP Victus aaya hai, 72–76k, 3 piece" — and the agent turns it into
 * proposals the owner approves (ADR-012).
 *
 * Read tools run immediately. Every write goes through a propose_* tool,
 * which only stores a proposal; nothing changes until the owner clicks
 * Approve in the admin UI.
 */

import { tool, type ToolSet } from "ai";
import { z } from "zod";
import type {
  ICategoryRepository,
  ILeadRepository,
  IProductRepository,
  ITicketRepository,
} from "@/ports/IRepository";
import type { LeadStatus, Product, TicketStatus } from "@/ports/types";
import {
  FaqCreateSchema,
  LeadStatusSchema,
  ProductCreateSchema,
  ProductUpdateSchema,
  TicketStatusSchema,
  type CopilotService,
} from "./CopilotService";

export const COPILOT_PROMPT_VERSION = "copilot-v1.0.0";

export interface CopilotToolDeps {
  service: CopilotService;
  products: IProductRepository;
  /** Meaning-based product search (falls back to name matching). */
  searchProducts: (query: string) => Promise<Product[]>;
  categories: ICategoryRepository;
  leads: ILeadRepository;
  tickets: ITicketRepository;
  actor: string;
}

const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "won", "lost"];
const TICKET_STATUSES: TicketStatus[] = ["new", "in_progress", "completed", "cancelled"];
const LIST_LIMIT = 15;

function productRow(p: Product) {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    price_min: p.price_min,
    price_max: p.price_max,
    quantity: p.quantity,
    is_active: p.is_active,
    is_featured: p.is_featured,
  };
}

export function buildCopilotTools(deps: CopilotToolDeps): ToolSet {
  const propose = (kind: Parameters<CopilotService["propose"]>[0]) => async (args: unknown) =>
    deps.service.propose(kind, args, deps.actor);

  return {
    search_products: tool({
      description:
        "Find products in the catalog by name or description (includes hidden products).",
      inputSchema: z.object({ query: z.string().min(1).max(200) }),
      execute: async ({ query }) => ({
        products: (await deps.searchProducts(query)).slice(0, 10).map(productRow),
      }),
    }),
    list_categories: tool({
      description: "List product categories (slug and name) for creating products.",
      inputSchema: z.object({}),
      execute: async () => ({
        categories: (await deps.categories.findAllActive()).map((c) => ({
          slug: c.slug,
          name: c.name,
        })),
      }),
    }),
    list_leads: tool({
      description: "List recent customer leads by status (purchase enquiries).",
      inputSchema: z.object({
        status: z.enum(LEAD_STATUSES as [LeadStatus, ...LeadStatus[]]).default("new"),
      }),
      execute: async ({ status }) => ({
        leads: (await deps.leads.findByStatus(status)).slice(0, LIST_LIMIT).map((l) => ({
          id: l.id,
          customer_name: l.customer_name,
          intent: l.intent,
          status: l.status,
          created_at: l.created_at,
        })),
      }),
    }),
    list_tickets: tool({
      description: "List repair/CCTV tickets by status.",
      inputSchema: z.object({
        status: z.enum(TICKET_STATUSES as [TicketStatus, ...TicketStatus[]]).default("new"),
      }),
      execute: async ({ status }) => ({
        tickets: (await deps.tickets.findByStatus(status)).slice(0, LIST_LIMIT).map((t) => ({
          id: t.id,
          customer_name: t.customer_name,
          device_type: t.device_type,
          problem: t.problem_description.slice(0, 120),
          status: t.status,
          created_at: t.created_at,
        })),
      }),
    }),
    propose_product_create: tool({
      description:
        "Propose adding a new product. Prices are whole rupees; public price is shown as a range. The owner must approve.",
      inputSchema: ProductCreateSchema,
      execute: propose("product_create"),
    }),
    propose_product_update: tool({
      description:
        "Propose changing an existing product (price range, stock quantity, visibility, featured, name, description). Use search_products first to get the id. The owner must approve.",
      inputSchema: ProductUpdateSchema,
      execute: propose("product_update"),
    }),
    propose_lead_status: tool({
      description:
        "Propose changing a lead's status, optionally with an owner note. The owner must approve.",
      inputSchema: LeadStatusSchema,
      execute: propose("lead_status"),
    }),
    propose_ticket_status: tool({
      description:
        "Propose changing a ticket's status, optionally with an owner note. The owner must approve.",
      inputSchema: TicketStatusSchema,
      execute: propose("ticket_status"),
    }),
    propose_faq: tool({
      description:
        "Propose a new public FAQ entry (category: hours, repairs, products, cctv or payments). Write it in clear English. The owner must approve.",
      inputSchema: FaqCreateSchema,
      execute: propose("faq_create"),
    }),
  };
}

export function buildCopilotSystemPrompt(params: {
  shopName: string;
  ownerName: string;
  now: Date;
  timeZone: string;
}): string {
  const today = params.now.toLocaleString("en-IN", {
    timeZone: params.timeZone,
    dateStyle: "full",
    timeStyle: "short",
  });
  return `You are the back-office copilot for ${params.shopName}, used only by the owner (${params.ownerName}).
Now: ${today}.

You help the owner update the catalog, leads, tickets and FAQs by talking naturally — in English, Hindi, Marathi or a mix. Reply in the owner's language, briefly.

How you work:
- Use search_products, list_categories, list_leads and list_tickets to find the exact records before proposing a change. Never guess ids.
- Every change MUST be a propose_* tool call. A proposal changes nothing: the owner reviews it and clicks Approve or Reject. Never say something "is done" or "updated" — say it is ready for approval.
- One proposal per distinct change. If the owner mentions several products, make several proposals.
- Interpret shorthand: "72-76k" = price_min 72000, price_max 76000; "3 piece" = quantity 3; "out of stock" = quantity 0; "hide" = is_active false.
- If required information is missing or ambiguous (which product? which price?), ask one short question instead of proposing.
- Prices are always whole rupees and shown to customers only as ranges.
- You cannot delete anything, send messages, or change settings; say so if asked.`;
}
