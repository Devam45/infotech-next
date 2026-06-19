/**
 * ToolDispatcher — the bridge between the LLM's tool calls and real services.
 *
 * When Gemini decides to call a tool (e.g., query_knowledge), the AI SDK
 * routes the validated args to one of this class's methods. Each method
 * is responsible for:
 *   1. Translating tool args to domain inputs (snake_case fields,
 *      defaults like status="new", phone normalization, etc.)
 *   2. Calling the relevant port (vector store, repository, embedding)
 *   3. Shaping the result back into the tool's output schema
 *   4. Catching errors and returning customer-friendly failure objects
 *      so the conversation never breaks even when the backend fails
 *
 * Design choices:
 *  - Class with constructor-injected ports (matches hexagonal style of
 *    existing services like KnowledgeIngestionService, ProductService).
 *  - Each method has its own try/catch boundary. Errors don't bubble up
 *    to the orchestrator — they become structured `success: false`
 *    results with a human-friendly message Gemini can pass on.
 *  - Phone normalization at this layer (not in tool schemas). Tool
 *    schemas accept loose formats; dispatcher normalizes to E.164
 *    before any DB write.
 *  - All four methods are independent. The dispatcher has no internal
 *    state — every call is self-contained.
 *
 * Used by:
 *  - AgentOrchestrator (INF-075) — wires dispatcher methods to each
 *    tool's execute() field before calling streamText().
 */

import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore, VectorMatch, VectorSearchOptions } from "@/ports/IVectorStore";
import type { ILeadRepository, ITicketRepository } from "@/ports/IRepository";
import type { LeadInput, TicketInput, DeviceType } from "@/ports/types";
import { logger } from "@/lib/logger";
import { normalizeIndianPhone } from "@/lib/phone-utils";
import type { z } from "zod";
import type { toolParameterSchemas } from "./tool-schemas";

// ============================================================================
// PUBLIC RESULT TYPES
// ============================================================================
//
// These shapes match the outputSchema entries in tool-schemas.ts.
// Keeping them as exported types here lets the orchestrator type-check
// what it forwards to Gemini.

export interface QueryKnowledgeResult {
  chunks: Array<{
    docTitle: string;
    docCategory: string;
    content: string;
    similarity: number;
  }>;
}

export interface SearchInventoryResult {
  products: Array<{
    id: string;
    name: string;
    brand: string | null;
    model: string | null;
    category: string;
    priceMin: number | null;
    priceMax: number | null;
    inStock: boolean;
    specs: Record<string, unknown>;
    similarity: number;
  }>;
}

export interface CreateLeadResult {
  success: boolean;
  leadId?: string;
  message: string;
}

export interface CreateTicketResult {
  success: boolean;
  ticketId?: string;
  message: string;
}

// ============================================================================
// PARAMETER TYPES (inferred from Zod schemas in tool-schemas.ts)
// ============================================================================

type QueryKnowledgeParams = z.infer<typeof toolParameterSchemas.query_knowledge>;
type SearchInventoryParams = z.infer<typeof toolParameterSchemas.search_inventory>;
type CreateLeadParams = z.infer<typeof toolParameterSchemas.create_lead>;
type CreateTicketParams = z.infer<typeof toolParameterSchemas.create_ticket>;

// ============================================================================
// DISPATCHER
// ============================================================================

export class ToolDispatcher {
  constructor(
    private readonly embeddings: IEmbeddingProvider,
    private readonly vectorStore: IVectorStore,
    private readonly leads: ILeadRepository,
    private readonly tickets: ITicketRepository,
  ) {}

  // --------------------------------------------------------------------------
  // query_knowledge
  // --------------------------------------------------------------------------

  /**
   * Embed the query and search the knowledge_chunks collection.
   * Returns the top matches formatted for the tool's output schema.
   */
  async queryKnowledge(args: QueryKnowledgeParams): Promise<QueryKnowledgeResult> {
    logger.debug("query_knowledge invoked", {
      queryLength: args.query.length,
      language: args.language,
    });

    const embedding = await this.embeddings.embed(args.query);
    const options: VectorSearchOptions = {
      limit: 5,
      threshold: 0.5,
      filter: { language: args.language },
    };
    const matches = await this.vectorStore.search("knowledge_chunks", embedding, options);

    return {
      chunks: matches.map((m) => ({
        docTitle: (m.metadata.doc_title as string | undefined) ?? "",
        docCategory: (m.metadata.doc_category as string | undefined) ?? "",
        content: m.content,
        similarity: m.score,
      })),
    };
  }

  // --------------------------------------------------------------------------
  // search_inventory
  // --------------------------------------------------------------------------

  /**
   * Embed the query and search the products collection.
   * Translates camelCase tool args (category, brand) to the snake_case
   * filter keys the vector adapter expects (category_slug, brand).
   */
  async searchInventory(args: SearchInventoryParams): Promise<SearchInventoryResult> {
    logger.debug("search_inventory invoked", {
      queryLength: args.query.length,
      category: args.category,
      brand: args.brand,
      maxResults: args.maxResults,
    });

    const embedding = await this.embeddings.embed(args.query);

    // Build the filter object expected by the Supabase vector adapter.
    // Keys here MUST match what SupabaseVectorAdapter.search reads.
    const filter: Record<string, unknown> = {};
    if (args.category) filter.category_slug = args.category;
    if (args.brand) filter.brand = args.brand;

    const options: VectorSearchOptions = {
      limit: args.maxResults,
      threshold: 0.4,
      filter,
    };
    const matches = await this.vectorStore.search("products", embedding, options);

    return {
      products: matches.map((m) => toProductResult(m)),
    };
  }

  // --------------------------------------------------------------------------
  // create_lead
  // --------------------------------------------------------------------------

  /**
   * Translate tool args to a LeadInput and persist via the repository.
   * Returns a structured success/failure result; never throws.
   */
  async createLead(args: CreateLeadParams): Promise<CreateLeadResult> {
    logger.debug("create_lead invoked", {
      customerNameLength: args.customerName.length,
      hasSuggestedProduct: Boolean(args.suggestedProductId),
    });

    const phone = normalizeIndianPhone(args.customerPhone);
    if (phone === null) {
      logger.warn("create_lead rejected: phone could not be normalized", {
        rawLength: args.customerPhone.length,
      });
      return {
        success: false,
        message: "I couldn't read that phone number — could you share it again as 10 digits?",
      };
    }

    const input: LeadInput = {
      conversation_id: null,
      suggested_product_id: args.suggestedProductId ?? null,
      customer_name: args.customerName,
      customer_phone: phone,
      intent: args.intent,
      requirements: args.requirements,
      notes: args.notes ?? null,
      owner_notes: null,
      status: "new",
    };

    try {
      const lead = await this.leads.create(input);
      logger.info("lead created", { leadId: lead.id });
      return {
        success: true,
        leadId: lead.id,
        message: `Thanks ${args.customerName.split(" ")[0]} — I've noted this down. Rahul will be in touch on this number soon.`,
      };
    } catch (e) {
      logger.error("create_lead failed", {
        err: e instanceof Error ? e.message : String(e),
      });
      return {
        success: false,
        message:
          "I'm having trouble saving that right now. Please WhatsApp Rahul directly at +91 98202 61344.",
      };
    }
  }

  // --------------------------------------------------------------------------
  // create_ticket
  // --------------------------------------------------------------------------

  /**
   * Translate tool args to a TicketInput and persist via the repository.
   * Returns a structured success/failure result; never throws.
   */
  async createTicket(args: CreateTicketParams): Promise<CreateTicketResult> {
    logger.debug("create_ticket invoked", {
      deviceType: args.deviceType,
      urgency: args.urgency,
      isInstallation: args.isInstallation,
    });

    const phone = normalizeIndianPhone(args.customerPhone);
    if (phone === null) {
      logger.warn("create_ticket rejected: phone could not be normalized", {
        rawLength: args.customerPhone.length,
      });
      return {
        success: false,
        message: "I couldn't read that phone number — could you share it again as 10 digits?",
      };
    }

    const input: TicketInput = {
      conversation_id: null,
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
    };

    try {
      const ticket = await this.tickets.create(input);
      logger.info("ticket created", {
        ticketId: ticket.id,
        deviceType: args.deviceType,
      });
      const firstName = args.customerName.split(" ")[0];
      const action = args.isInstallation ? "installation" : "repair";
      return {
        success: true,
        ticketId: ticket.id,
        message: `Got it ${firstName} — ${action} noted. Rahul will see this and prepare. We'll reach out to confirm timing.`,
      };
    } catch (e) {
      logger.error("create_ticket failed", {
        err: e instanceof Error ? e.message : String(e),
      });
      return {
        success: false,
        message:
          "I'm having trouble saving that right now. Please WhatsApp Rahul directly at +91 98202 61344.",
      };
    }
  }
}

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

/**
 * Map a VectorMatch from the products collection into the
 * SearchInventoryResult product shape. Centralized so we don't
 * duplicate the metadata-key knowledge across tests and the method.
 *
 * Source: SupabaseVectorAdapter populates these metadata keys when
 * mapping `search_products` RPC results. Keep this function aligned
 * with that mapping.
 */
function toProductResult(m: VectorMatch): SearchInventoryResult["products"][number] {
  const quantity = (m.metadata.quantity as number | undefined) ?? 0;
  return {
    id: m.id,
    name: m.content,
    brand: (m.metadata.brand as string | null | undefined) ?? null,
    model: (m.metadata.model as string | null | undefined) ?? null,
    category: (m.metadata.category_slug as string | undefined) ?? "",
    priceMin: (m.metadata.price_min as number | null | undefined) ?? null,
    priceMax: (m.metadata.price_max as number | null | undefined) ?? null,
    inStock: quantity > 0,
    specs: (m.metadata.specs as Record<string, unknown> | undefined) ?? {},
    similarity: m.score,
  };
}
