/**
 * Tool schemas for the agent (INF-072, refactored in INF-075).
 *
 * Defines the four tools Gemini can call during a conversation:
 * query_knowledge, search_inventory, create_lead, create_ticket.
 *
 * Structure:
 *   - Zod parameter schemas exported for use in dispatcher and tests
 *   - Tool descriptions written to help the model decide WHEN to call
 *   - buildAgentTools(dispatcher) factory returns the tools with
 *     execute() functions wired to the dispatcher's methods
 *
 * Why a builder function (not a static export):
 *   The tools need to reach a live ToolDispatcher instance to actually
 *   do work. Rather than mutate a module-level export at boot time
 *   (side-effect-y and hard to test), we build the tools object on
 *   demand with the dispatcher injected. This also means orchestrator
 *   tests can pass a fake dispatcher without touching module internals.
 *
 * Tool names follow the agent-design spec: snake_case
 * (query_knowledge, search_inventory, create_lead, create_ticket).
 * TypeScript identifiers use the JS-friendly camelCase/PascalCase forms.
 *
 * Used by:
 *   - AgentOrchestrator (INF-075) — calls buildAgentTools(dispatcher)
 *     and passes the result to streamText()
 */

import { tool } from "ai";
import { z } from "zod";
import type { ToolContext, ToolDispatcher } from "./ToolDispatcher";

// ============================================================================
// SHARED PARAMETER SCHEMAS
// ============================================================================

const CustomerPhoneSchema = z
  .string()
  .min(1)
  .refine((s) => s.replace(/\D/g, "").length >= 10, {
    message: "Phone must contain at least 10 digits",
  });

const CustomerNameSchema = z.string().trim().min(1).max(100);

// ============================================================================
// PARAMETER SCHEMAS (per tool)
// ============================================================================

export const QueryKnowledgeParamsSchema = z.object({
  query: z
    .string()
    .min(1)
    .max(500)
    .describe(
      "The factual or how-to question to look up. Use the customer's own words rephrased as a search query.",
    ),
  language: z
    .enum(["en", "hi", "mr"])
    .default("en")
    .describe("Which language version of the KB to search. Defaults to English."),
});

export const SearchInventoryParamsSchema = z.object({
  query: z
    .string()
    .min(1)
    .max(300)
    .describe(
      "Semantic description of what the customer is looking for. Example: 'gaming laptop with dedicated GPU under 80000 rupees'.",
    ),
  category: z
    .string()
    .optional()
    .describe(
      "Narrow to a specific category slug if known (e.g. 'laptops', 'printers', 'monitors'). Omit to search all.",
    ),
  brand: z
    .string()
    .optional()
    .describe(
      "Narrow to a brand if the customer specified one (e.g. 'Dell', 'HP'). Omit if no brand was mentioned.",
    ),
  maxResults: z
    .number()
    .int()
    .min(1)
    .max(10)
    .default(5)
    .describe(
      "How many products to return. Default 5; rarely need more than 3 for a recommendation.",
    ),
});

export const CreateLeadParamsSchema = z.object({
  customerName: CustomerNameSchema.describe(
    'The name the customer told you. If they haven\'t given one, ask for it before calling — never a placeholder such as "Customer".',
  ),
  customerPhone: CustomerPhoneSchema.describe(
    "Customer's phone number. Accept whatever format they provided; normalization happens server-side.",
  ),
  intent: z
    .string()
    .min(1)
    .max(200)
    .describe("Short description of what they want to buy. Example: 'gaming laptop for college'."),
  requirements: z
    .record(z.string(), z.unknown())
    .default({})
    .describe(
      "Structured details captured during the conversation. Common keys: budget, useCase, preferredBrand, mustHaves, timeline.",
    ),
  suggestedProductId: z
    .string()
    .uuid()
    .optional()
    .describe(
      "If you recommended a specific product (UUID from search_inventory results), include it here so the owner knows what to follow up on.",
    ),
  notes: z
    .string()
    .max(500)
    .optional()
    .describe("Free-form notes about the conversation that would help the owner follow up."),
});

export const CreateTicketParamsSchema = z.object({
  customerName: CustomerNameSchema.describe(
    'The name the customer told you. If they haven\'t given one, ask for it before calling — never a placeholder such as "Customer".',
  ),
  customerPhone: CustomerPhoneSchema.describe("Customer's phone for repair status updates."),
  deviceType: z
    .enum(["laptop", "desktop", "printer", "cctv"])
    .describe("Type of device being repaired."),
  brandModel: z
    .string()
    .max(100)
    .optional()
    .describe("Brand and model if the customer mentioned it. Example: 'HP Pavilion 14'."),
  problemDescription: z
    .string()
    .min(10)
    .max(1000)
    .describe(
      "Description of what's wrong, as the customer described it. Include any troubleshooting they've already tried.",
    ),
  urgency: z
    .enum(["low", "medium", "high"])
    .default("medium")
    .describe(
      "Inferred urgency: 'high' if business-critical, 'low' if minor, 'medium' for most cases.",
    ),
  preferredTime: z
    .string()
    .max(100)
    .optional()
    .describe(
      "If the customer mentioned a preferred drop-off or pickup time, capture it verbatim.",
    ),
  isInstallation: z
    .boolean()
    .default(false)
    .describe("True if this is a new installation request rather than a repair."),
});

// ============================================================================
// RESULT SCHEMAS
// ============================================================================
//
// Results are structured data only. The model phrases every outcome for
// the customer in their own language; the chat UI renders products and
// confirmations as cards from these same objects.

export const QueryKnowledgeResultSchema = z.object({
  chunks: z.array(
    z.object({
      docTitle: z.string(),
      docCategory: z.string(),
      language: z.string(),
      content: z.string(),
      similarity: z.number(),
    }),
  ),
});

export const SearchInventoryResultSchema = z.object({
  products: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      brand: z.string().nullable(),
      model: z.string().nullable(),
      category: z.string(),
      condition: z.string().nullable(),
      priceMin: z.number().nullable(),
      priceMax: z.number().nullable(),
      inStock: z.boolean(),
      specs: z.record(z.string(), z.unknown()),
      imageUrl: z.string().nullable(),
      url: z.string(),
      similarity: z.number(),
    }),
  ),
});

const CaptureFailureSchema = z.object({
  success: z.literal(false),
  reason: z.enum(["invalid_phone", "save_failed"]),
});

export const CreateLeadResultSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    leadId: z.string().uuid(),
    reference: z.string(),
    customerFirstName: z.string(),
  }),
  CaptureFailureSchema,
]);

export const CreateTicketResultSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    ticketId: z.string().uuid(),
    reference: z.string(),
    customerFirstName: z.string(),
    kind: z.enum(["repair", "installation"]),
  }),
  CaptureFailureSchema,
]);

// ============================================================================
// TOOL DESCRIPTIONS (mirror the system prompt's tool-use section)
// ============================================================================

const QUERY_KNOWLEDGE_DESCRIPTION = `Search the shop's knowledge base for grounded answers about computer specifications, buying guidance, common device problems, security and backup advice, and general computing literacy.

Call this whenever a customer asks a factual or how-to question — spec explanations, buying recommendations, problem diagnosis, comparisons between products or technologies.

Do NOT call this for shop-specific policies (warranty terms, repair pricing, turnaround commitments, return policies). Those are not in the KB — defer them to the shop owner.

Do NOT call this for greetings, acknowledgments, clarifying questions, or shop information already provided in the system prompt (hours, address, phone).`;

const SEARCH_INVENTORY_DESCRIPTION = `Search the shop's actual product catalog semantically. Use when the conversation moves from "what should I get" to "what do you have" — i.e. when you're ready to recommend specific items.

Always run this BEFORE telling a customer about specific products, prices, or availability. Never invent product details from memory. Results are shown to the customer as product cards automatically.

If the search returns nothing relevant, say so directly and offer to have the owner source the item.`;

const CREATE_LEAD_DESCRIPTION = `Record a customer's buying interest so the shop owner can follow up with current pricing and availability. The owner is notified immediately.

Call this ONLY when ALL of the following are true:
- The customer has expressed genuine buying intent (not just browsing or asking general questions)
- You have their name AND phone number
- You have enough detail about what they want for a useful follow-up

Do NOT call this for casual inquiries, spec questions without buying intent, or before you have the required information.`;

const CREATE_TICKET_DESCRIPTION = `Record a repair or installation request for a laptop, desktop, printer or CCTV system so the shop owner can prepare. The owner is notified immediately.

Call this ONLY when ALL of the following are true:
- The customer has a broken device or installation need within the four supported device types
- They want it serviced
- You have their name AND phone number
- You have a clear description of the problem

Before suggesting a drop-off, offer 2-3 simple things to try at home when appropriate.`;

// ============================================================================
// TOOL BUILDER
// ============================================================================

/**
 * Build the tool set with each tool's execute() wired to the given
 * dispatcher's methods.
 *
 * Called by the orchestrator once per request (or once per orchestrator
 * instance if the dispatcher is stable), then passed to streamText's
 * `tools` parameter.
 *
 * This factory pattern (rather than a static export) means:
 *   - No module-level side effects
 *   - Testable: tests pass a fake dispatcher
 *   - Multiple orchestrator instances with different dispatchers can
 *     coexist (useful for testing, A/B experiments, etc.)
 */
export function buildAgentTools(dispatcher: ToolDispatcher, context: ToolContext) {
  return {
    query_knowledge: tool({
      description: QUERY_KNOWLEDGE_DESCRIPTION,
      inputSchema: QueryKnowledgeParamsSchema,
      outputSchema: QueryKnowledgeResultSchema,
      execute: async (args) => dispatcher.queryKnowledge(args),
    }),
    search_inventory: tool({
      description: SEARCH_INVENTORY_DESCRIPTION,
      inputSchema: SearchInventoryParamsSchema,
      outputSchema: SearchInventoryResultSchema,
      execute: async (args) => dispatcher.searchInventory(args),
    }),
    create_lead: tool({
      description: CREATE_LEAD_DESCRIPTION,
      inputSchema: CreateLeadParamsSchema,
      outputSchema: CreateLeadResultSchema,
      execute: async (args) => dispatcher.createLead(args, context),
    }),
    create_ticket: tool({
      description: CREATE_TICKET_DESCRIPTION,
      inputSchema: CreateTicketParamsSchema,
      outputSchema: CreateTicketResultSchema,
      execute: async (args) => dispatcher.createTicket(args, context),
    }),
  } as const;
}

// ============================================================================
// EXPORTS FOR TESTS AND DISPATCHER
// ============================================================================

/**
 * Type-level handle to the tool set. Useful in the orchestrator and
 * in tests that need to reason about the tools' shape.
 */
export type AgentTools = ReturnType<typeof buildAgentTools>;

/**
 * Parameter schemas exported so the dispatcher can use z.infer<> to
 * type its method arguments consistently with the tool contracts.
 */
export const toolParameterSchemas = {
  query_knowledge: QueryKnowledgeParamsSchema,
  search_inventory: SearchInventoryParamsSchema,
  create_lead: CreateLeadParamsSchema,
  create_ticket: CreateTicketParamsSchema,
} as const;

export const toolResultSchemas = {
  query_knowledge: QueryKnowledgeResultSchema,
  search_inventory: SearchInventoryResultSchema,
  create_lead: CreateLeadResultSchema,
  create_ticket: CreateTicketResultSchema,
} as const;
