/**
 * ToolDispatcher — the bridge between the LLM's tool calls and real services.
 *
 * When the model calls a tool, the AI SDK routes the validated args to one
 * of these methods. Each method:
 *   1. Translates tool args to domain inputs (normalizes phones, etc.)
 *   2. Calls the relevant ports (vector store, repositories, notifier)
 *   3. Returns STRUCTURED data only — never customer-facing sentences.
 *      The model phrases outcomes in the customer's language, and the chat
 *      UI renders cards from the same objects.
 *   4. Converts failures into `{ success: false, reason }` results so a
 *      backend hiccup never breaks the conversation.
 *
 * Leads and tickets are linked to the chat's conversation row (via the
 * per-request ToolContext) so the owner can read the full transcript, and
 * the owner is emailed as soon as a record is saved.
 */

import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore, VectorMatch, VectorSearchOptions } from "@/ports/IVectorStore";
import type {
  IConversationRepository,
  ILeadRepository,
  ITicketRepository,
} from "@/ports/IRepository";
import type {
  Conversation,
  DeviceType,
  Lead,
  LeadInput,
  Ticket,
  TicketInput,
  TicketStatus,
} from "@/ports/types";
import type { SupportedLanguage } from "@/ports/ILanguageDetector";
import type { IAuditLog } from "@/ports/ICopilot";
import { logger } from "@/lib/logger";
import { normalizeIndianPhone } from "@/lib/phone-utils";
import { knowledgeText } from "@/lib/price-passages";
import { referenceCode } from "@/lib/reference-code";
import { zonedDate } from "@/lib/shop-closure";
import { CONSENT_NOTICE_VERSION } from "@/core/domain/consent";
import type { z } from "zod";
import type { toolParameterSchemas, toolResultSchemas } from "./tool-schemas";

// ============================================================================
// TYPES
// ============================================================================

export type QueryKnowledgeResult = z.infer<typeof toolResultSchemas.query_knowledge>;
export type SearchInventoryResult = z.infer<typeof toolResultSchemas.search_inventory>;
export type CreateLeadResult = z.infer<typeof toolResultSchemas.create_lead>;
export type CreateTicketResult = z.infer<typeof toolResultSchemas.create_ticket>;
export type CheckRepairStatusResult = z.infer<typeof toolResultSchemas.check_repair_status>;

type QueryKnowledgeParams = z.infer<typeof toolParameterSchemas.query_knowledge>;
type SearchInventoryParams = z.infer<typeof toolParameterSchemas.search_inventory>;
type CreateLeadParams = z.infer<typeof toolParameterSchemas.create_lead>;
type CreateTicketParams = z.infer<typeof toolParameterSchemas.create_ticket>;
type CheckRepairStatusParams = z.infer<typeof toolParameterSchemas.check_repair_status>;

/** Per-request context the tools need but the model must not control. */
export interface ToolContext {
  /** conversations.id for this chat session, or null if persistence failed. */
  conversationId: string | null;
  /** The owner is updating prices (PRICES_ON_REQUEST): search results carry none. */
  pricesOnRequest?: boolean;
  /** The shop's IANA time zone, for the dates in results. */
  timeZone?: string;
  /** The number customers should call, for results that ask them to. */
  shopPhone?: string;
  /** The owner's first name, for results that say who gets in touch. */
  owner?: string;
}

export interface CaptureNotifier {
  notifyLead(lead: Lead, conversation: Conversation | null): Promise<unknown>;
  notifyTicket(ticket: Ticket, conversation: Conversation | null): Promise<unknown>;
}

export interface ProductImageLookup {
  primaryImageUrls(productIds: string[]): Promise<Record<string, string>>;
}

export interface ToolDispatcherDeps {
  embeddings: IEmbeddingProvider;
  vectorStore: IVectorStore;
  leads: ILeadRepository;
  tickets: ITicketRepository;
  conversations: IConversationRepository;
  productImages: ProductImageLookup;
  notifier: CaptureNotifier;
  /** Records leads/tickets the assistant creates (source "agent"). No personal data. */
  audit?: IAuditLog;
}

/**
 * How much one lookup brings. The right guide was in the first three for all
 * 26 questions of the retrieval check (2026-12-31); more only pushed the answer
 * over the main model's free 8,000 tokens a minute, onto a weaker model. In
 * bytes, because Devanagari costs about twice as many tokens per letter.
 */
const KNOWLEDGE_LIMIT = 3;
const KNOWLEDGE_BYTES = 4_500;
const KNOWLEDGE_THRESHOLD = 0.5;
/**
 * For a lookup nobody asked for. The shop's own topics match a guide at 0.62
 * or more; "thanks", a phone number or a joke stay below 0.6.
 */
const GUIDES_THRESHOLD = 0.62;
/** The guides usually take half a second; the answer never waits longer than this. */
const GUIDES_TIMEOUT_MS = 2_000;
const INVENTORY_THRESHOLD = 0.4;
const ALL_TICKET_STATUSES: TicketStatus[] = ["new", "in_progress", "completed", "cancelled"];
/** Newest bookings of one phone number to look through. */
const STATUS_LOOKUP_LIMIT = 50;

// ============================================================================
// DISPATCHER
// ============================================================================

export class ToolDispatcher {
  constructor(private readonly deps: ToolDispatcherDeps) {}

  // --------------------------------------------------------------------------
  // query_knowledge
  // --------------------------------------------------------------------------

  /**
   * Semantic search over the knowledge base. For non-English queries we
   * search both the customer's language and English and merge by score —
   * the English KB is larger, and the model can translate what it finds.
   */
  async queryKnowledge(
    args: QueryKnowledgeParams,
    context?: ToolContext,
  ): Promise<QueryKnowledgeResult> {
    logger.debug("query_knowledge invoked", {
      queryLength: args.query.length,
      language: args.language,
    });

    const embedding = await this.deps.embeddings.embed(args.query);
    return this.passages(embedding, args.language, KNOWLEDGE_THRESHOLD, context);
  }

  /**
   * The passages for a message before any model has read it, so the first model
   * call can already answer. Null when the guides don't cover the message or
   * don't come back in time; the model can still ask for them itself.
   */
  async guidesFor(
    text: string,
    /** Known a moment later; the two are worked out side by side. */
    language: Promise<SupportedLanguage>,
    context?: ToolContext,
  ): Promise<QueryKnowledgeResult | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const embedding = this.deps.embeddings.embed(text);
      embedding.catch(() => undefined); // it may fail before it is read below
      const lang = await language;
      const look = embedding.then((vector) =>
        this.passages(vector, lang, GUIDES_THRESHOLD, context),
      );
      const late = new Promise<null>((resolve) => {
        timer = setTimeout(resolve, GUIDES_TIMEOUT_MS, null);
      });
      const found = await Promise.race([look, late]);
      return found?.chunks.length ? found : null;
    } catch (err) {
      logger.warn("guides not looked up ahead", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async passages(
    embedding: number[],
    language: SupportedLanguage,
    threshold: number,
    context?: ToolContext,
  ): Promise<QueryKnowledgeResult> {
    const languages: SupportedLanguage[] = language === "en" ? ["en"] : [language, "en"];

    const batches = await Promise.all(
      languages.map((language) => {
        const options: VectorSearchOptions = {
          limit: KNOWLEDGE_LIMIT,
          threshold,
          filter: { language },
        };
        return this.deps.vectorStore
          .search("knowledge_chunks", embedding, options)
          .then((matches) => matches.map((m) => ({ match: m, language })));
      }),
    );

    const ranked = batches
      .flat()
      .filter(({ match }) => match.score >= threshold)
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, KNOWLEDGE_LIMIT)
      .map(({ match, language }) => ({
        docTitle: (match.metadata.doc_title as string | undefined) ?? "",
        docCategory: (match.metadata.doc_category as string | undefined) ?? "",
        language,
        content: knowledgeText(match.content, context?.pricesOnRequest === true),
        similarity: match.score,
      }));

    let room = KNOWLEDGE_BYTES;
    return {
      chunks: ranked.filter(({ content }, i) => {
        const size = Buffer.byteLength(content);
        if (i > 0 && size > room) return false;
        room -= size;
        return true;
      }),
    };
  }

  // --------------------------------------------------------------------------
  // search_inventory
  // --------------------------------------------------------------------------

  async searchInventory(
    args: SearchInventoryParams,
    context?: ToolContext,
  ): Promise<SearchInventoryResult> {
    logger.debug("search_inventory invoked", {
      queryLength: args.query.length,
      category: args.category,
      brand: args.brand,
      maxResults: args.maxResults,
    });

    const embedding = await this.deps.embeddings.embed(args.query);

    // Keys here MUST match what SupabaseVectorAdapter.search reads.
    const filter: Record<string, unknown> = {};
    if (args.category) filter.category_slug = args.category;
    if (args.brand) filter.brand = args.brand;

    const matches = await this.deps.vectorStore.search("products", embedding, {
      limit: args.maxResults,
      threshold: INVENTORY_THRESHOLD,
      filter,
    });

    // Images are decoration: a lookup failure must not lose the results.
    let imageUrls: Record<string, string> = {};
    try {
      imageUrls = await this.deps.productImages.primaryImageUrls(matches.map((m) => m.id));
    } catch (err) {
      logger.warn("search_inventory: image lookup failed", {
        err: err instanceof Error ? err.message : String(err),
      });
    }

    const products = matches.map((m) => toProductResult(m, imageUrls[m.id] ?? null));
    // While prices are on request the model and the chat's cards get none to show.
    if (context?.pricesOnRequest)
      return { products: products.map((p) => ({ ...p, priceMin: null, priceMax: null })) };
    return { products };
  }

  // --------------------------------------------------------------------------
  // create_lead
  // --------------------------------------------------------------------------

  async createLead(args: CreateLeadParams, context: ToolContext): Promise<CreateLeadResult> {
    logger.debug("create_lead invoked", {
      hasSuggestedProduct: Boolean(args.suggestedProductId),
      hasConversation: Boolean(context.conversationId),
    });

    const phone = normalizeIndianPhone(args.customerPhone);
    if (phone === null) return { success: false, reason: "invalid_phone" };

    const input: LeadInput = {
      conversation_id: context.conversationId,
      suggested_product_id: args.suggestedProductId ?? null,
      customer_name: args.customerName,
      customer_phone: phone,
      intent: args.intent,
      requirements: args.requirements,
      notes: args.notes ?? null,
      owner_notes: null,
      status: "new",
      consent_notice_version: CONSENT_NOTICE_VERSION,
    };

    let lead: Lead;
    try {
      lead = await this.deps.leads.create(input);
    } catch (e) {
      logger.error("create_lead failed", { err: e instanceof Error ? e.message : String(e) });
      return { success: false, reason: "save_failed" };
    }
    logger.info("lead created", { leadId: lead.id });
    await this.deps.audit?.record({
      actor: "assistant",
      source: "agent",
      action: "lead.create",
      entity_type: "lead",
      entity_id: lead.id,
      after: { status: lead.status, intent: args.intent },
    });

    const conversation = await this.tagConversation(context, {
      customer_name: args.customerName,
      customer_phone: phone,
      detected_intent: "buy",
    });
    await this.deps.notifier.notifyLead(lead, conversation);

    return {
      success: true,
      leadId: lead.id,
      reference: referenceCode("L", lead.id),
      customerFirstName: firstName(args.customerName),
    };
  }

  // --------------------------------------------------------------------------
  // create_ticket
  // --------------------------------------------------------------------------

  async createTicket(args: CreateTicketParams, context: ToolContext): Promise<CreateTicketResult> {
    logger.debug("create_ticket invoked", {
      deviceType: args.deviceType,
      urgency: args.urgency,
      isInstallation: args.isInstallation,
    });

    const phone = normalizeIndianPhone(args.customerPhone);
    if (phone === null) return { success: false, reason: "invalid_phone" };

    const input: TicketInput = {
      conversation_id: context.conversationId,
      customer_name: args.customerName,
      customer_phone: phone,
      device_type: args.deviceType as DeviceType,
      brand_model: args.brandModel ?? null,
      problem_description: args.problemDescription,
      urgency: args.urgency,
      estimated_price_min: null,
      estimated_price_max: null,
      preferred_time: args.preferredTime ?? null,
      is_installation: args.isInstallation,
      status: "new",
      owner_notes: null,
      consent_notice_version: CONSENT_NOTICE_VERSION,
    };

    let ticket: Ticket;
    try {
      ticket = await this.deps.tickets.create(input);
    } catch (e) {
      logger.error("create_ticket failed", { err: e instanceof Error ? e.message : String(e) });
      return { success: false, reason: "save_failed" };
    }
    logger.info("ticket created", { ticketId: ticket.id, deviceType: args.deviceType });
    await this.deps.audit?.record({
      actor: "assistant",
      source: "agent",
      action: "ticket.create",
      entity_type: "ticket",
      entity_id: ticket.id,
      after: {
        status: ticket.status,
        device_type: args.deviceType,
        urgency: args.urgency,
        is_installation: args.isInstallation,
      },
    });

    const conversation = await this.tagConversation(context, {
      customer_name: args.customerName,
      customer_phone: phone,
      detected_intent:
        args.isInstallation && args.deviceType === "cctv" ? "cctv_install" : "repair",
    });
    await this.deps.notifier.notifyTicket(ticket, conversation);

    return {
      success: true,
      ticketId: ticket.id,
      reference: referenceCode("T", ticket.id),
      customerFirstName: firstName(args.customerName),
      kind: args.isInstallation ? "installation" : "repair",
    };
  }

  // --------------------------------------------------------------------------
  // check_repair_status
  // --------------------------------------------------------------------------

  /**
   * Status of a booked repair or installation. The code and the phone must
   * belong to the same booking, and a mismatch never says which one was
   * wrong, so the tool can't be used to find out who booked what.
   */
  async checkRepairStatus(
    args: CheckRepairStatusParams,
    context: ToolContext,
  ): Promise<CheckRepairStatusResult> {
    const phone = normalizeIndianPhone(args.customerPhone);
    if (phone === null) return { found: false, reason: "invalid_phone" };

    let tickets: Ticket[];
    try {
      tickets = await this.deps.tickets.search({
        statuses: ALL_TICKET_STATUSES,
        query: phone,
        limit: STATUS_LOOKUP_LIMIT,
      });
    } catch (e) {
      logger.error("check_repair_status failed", {
        err: e instanceof Error ? e.message : String(e),
      });
      return { found: false, reason: "lookup_failed" };
    }

    // Codes are hex, so the T prefix, spaces and dashes can all be dropped.
    const code = `T-${args.reference.toUpperCase().replace(/[^0-9A-F]/g, "")}`;
    const ticket = tickets.find(
      (t) => t.customer_phone === phone && referenceCode("T", t.id) === code,
    );
    logger.info("repair status checked", { found: Boolean(ticket) });
    if (!ticket) return { found: false, reason: "no_match" };

    const day = (iso: string) => zonedDate(new Date(iso), context.timeZone ?? "UTC");
    return {
      found: true,
      reference: code,
      kind: ticket.is_installation ? "installation" : "repair",
      deviceType: ticket.device_type,
      status: ticket.status,
      requestedOn: day(ticket.created_at),
      updatedOn: day(ticket.updated_at),
    };
  }

  // --------------------------------------------------------------------------

  /**
   * Attach customer details and intent to the conversation row so the
   * transcripts browser shows who each chat was with. Best-effort.
   */
  private async tagConversation(
    context: ToolContext,
    patch: Pick<Conversation, "customer_name" | "customer_phone" | "detected_intent">,
  ): Promise<Conversation | null> {
    if (!context.conversationId) return null;
    try {
      return await this.deps.conversations.update(context.conversationId, patch);
    } catch (err) {
      logger.warn("could not tag conversation with customer details", {
        conversationId: context.conversationId,
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}

// ============================================================================
// HELPERS
// ============================================================================

function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? full;
}

/**
 * Map a VectorMatch from the products collection into the tool result.
 * Metadata keys mirror what SupabaseVectorAdapter populates from the
 * search_products RPC.
 */
function toProductResult(
  m: VectorMatch,
  imageUrl: string | null,
): SearchInventoryResult["products"][number] {
  const quantity = (m.metadata.quantity as number | undefined) ?? 0;
  return {
    id: m.id,
    name: m.content,
    brand: (m.metadata.brand as string | null | undefined) ?? null,
    model: (m.metadata.model as string | null | undefined) ?? null,
    category: (m.metadata.category_slug as string | undefined) ?? "",
    condition: (m.metadata.condition as string | null | undefined) ?? null,
    priceMin: (m.metadata.price_min as number | null | undefined) ?? null,
    priceMax: (m.metadata.price_max as number | null | undefined) ?? null,
    inStock: quantity > 0,
    specs: (m.metadata.specs as Record<string, unknown> | undefined) ?? {},
    imageUrl,
    url: `/inventory/${m.id}`,
    similarity: m.score,
  };
}
