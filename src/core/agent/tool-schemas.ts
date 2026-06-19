/**
 * Tool schemas for the agent (INF-072).
 *
 * These are the four tools Gemini can call during a conversation. Each
 * tool is defined as a contract: description (when to call), parameters
 * (what Gemini must provide), output schema (what the model receives
 * back). The execute() functions are STUBBED in this file — INF-073
 * wires them to real handlers via the dispatcher.
 *
 * Tool names follow the agent-design spec: snake_case (query_knowledge,
 * search_inventory, create_lead, create_ticket). TypeScript identifiers
 * use the JS-friendly camelCase/PascalCase forms of those names.
 *
 * Why we keep tool schemas separate from domain schemas:
 *  Tool parameter schemas capture INTENT — only what Gemini needs to
 *  express to invoke an action. Domain schemas (Lead, Ticket, etc.)
 *  capture PERSISTENCE — every field needed to save a row. The
 *  dispatcher translates from tool-args to domain-input, applying
 *  defaults (e.g. lead.status = "new") so the model never has to think
 *  about those.
 *
 * Why descriptions read like instructions, not docs:
 *  These strings are part of the tool-selection prompt Gemini receives.
 *  Their job is to help the model decide WHEN to call this tool, not
 *  to explain WHAT it does mechanically. We mirror the language of the
 *  system prompt so the agent has a consistent voice across system
 *  instructions and tool selection.
 *
 * Used by:
 *  - AgentOrchestrator (INF-075) — passes `agentTools` to streamText()
 *  - tool-dispatcher (INF-073) — wires execute() to real services
 */

import { tool } from "ai";
import { z } from "zod";

// ============================================================================
// SHARED PARAMETER SCHEMAS
// ============================================================================

/**
 * Customer phone (loose validation).
 *
 * Accepts a wide range of formats the model might capture from
 * conversation: "+91 98202 61344", "9820261344", "+919820261344",
 * "98202-61344", etc. We just require at least 10 digits after
 * stripping non-digit characters.
 *
 * Strict E.164 normalization happens in the dispatcher (INF-073)
 * before persistence. Keeping the tool layer loose lets the model
 * capture whatever the customer typed without rejection thrash.
 */
const CustomerPhoneSchema = z
  .string()
  .min(1)
  .refine((s) => s.replace(/\D/g, "").length >= 10, {
    message: "Phone must contain at least 10 digits",
  });

/**
 * Customer name. Allows international characters (Indian names with
 * diacritics, multi-word names with hyphens). Just requires non-empty
 * and reasonable length.
 */
const CustomerNameSchema = z.string().trim().min(1).max(100);

// ============================================================================
// TOOL: query_knowledge
// ============================================================================

const QueryKnowledgeParamsSchema = z.object({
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

const QueryKnowledgeResultSchema = z.object({
  chunks: z.array(
    z.object({
      docTitle: z.string(),
      docCategory: z.string(),
      content: z.string(),
      similarity: z.number(),
    }),
  ),
});

export const queryKnowledgeTool = tool({
  description: `Search the shop's knowledge base for grounded answers about computer specifications, buying guidance, common device problems, security and backup advice, and general computing literacy.

Call this whenever a customer asks a factual or how-to question — spec explanations, buying recommendations, problem diagnosis, comparisons between products or technologies.

Do NOT call this for shop-specific policies (warranty terms, repair pricing, turnaround commitments, return policies). Those are not in the KB — deflect them to Rahul.

Do NOT call this for greetings, acknowledgments, clarifying questions, or shop information already provided in the system prompt (hours, address, phone).`,
  inputSchema: QueryKnowledgeParamsSchema,
  outputSchema: QueryKnowledgeResultSchema,
  execute: async () => {
    throw new Error(
      "query_knowledge.execute is not yet implemented. Wire it in the dispatcher (INF-073).",
    );
  },
});

// ============================================================================
// TOOL: search_inventory
// ============================================================================

const SearchInventoryParamsSchema = z.object({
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

const SearchInventoryResultSchema = z.object({
  products: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      brand: z.string().nullable(),
      model: z.string().nullable(),
      category: z.string(),
      priceMin: z.number().nullable(),
      priceMax: z.number().nullable(),
      inStock: z.boolean(),
      specs: z.record(z.string(), z.unknown()),
      similarity: z.number(),
    }),
  ),
});

export const searchInventoryTool = tool({
  description: `Search the shop's actual product catalog. Use when the customer's conversation moves from "what should I get" to "what do you have" — i.e. when you're ready to recommend specific items we might stock.

Always run this BEFORE telling a customer about specific products, prices, or availability. Never invent product details from memory.

If the search returns nothing relevant, say so directly and offer to have Rahul source the item.`,
  inputSchema: SearchInventoryParamsSchema,
  outputSchema: SearchInventoryResultSchema,
  execute: async () => {
    throw new Error(
      "search_inventory.execute is not yet implemented. Wire it in the dispatcher (INF-073).",
    );
  },
});

// ============================================================================
// TOOL: create_lead
// ============================================================================

const CreateLeadParamsSchema = z.object({
  customerName: CustomerNameSchema.describe("Customer's name as they shared it."),
  customerPhone: CustomerPhoneSchema.describe(
    "Customer's phone number. Accept whatever format they provided; normalization happens server-side.",
  ),
  intent: z
    .string()
    .min(1)
    .max(200)
    .describe(
      "Short description of what they want to buy. Example: 'gaming laptop for college', 'office desktop with billing software'.",
    ),
  requirements: z
    .record(z.string(), z.unknown())
    .default({})
    .describe(
      "Structured details captured during the conversation. Common keys: budget, useCase, preferredBrand, mustHaves, timeline. Free-form; whatever's relevant.",
    ),
  suggestedProductId: z
    .string()
    .uuid()
    .optional()
    .describe(
      "If you recommended a specific product (UUID from search_inventory results), include it here so Rahul knows what to follow up on.",
    ),
  notes: z
    .string()
    .max(500)
    .optional()
    .describe(
      "Free-form notes about the conversation that would help Rahul follow up. Keep brief.",
    ),
});

const CreateLeadResultSchema = z.object({
  success: z.boolean(),
  leadId: z.string().uuid().optional(),
  message: z
    .string()
    .describe("Human-readable confirmation or error message to pass back to the customer."),
});

export const createLeadTool = tool({
  description: `Record a customer's buying interest so Rahul can follow up with current pricing, availability, and a real conversation.

Call this ONLY when ALL of the following are true:
- The customer has expressed genuine buying intent (not just browsing or asking general questions)
- You have their name AND phone number
- You have enough detail about what they want for Rahul to prepare a useful follow-up (use case + at least one of: budget, preferred brand, specific model)

Frame the capture naturally in conversation — not as a form submission. Example phrasing: "Let me jot this down so Rahul can follow up with specific pricing — what's the best number to reach you on?"

Do NOT call this for casual inquiries, spec questions without buying intent, or before you have the required information.`,
  inputSchema: CreateLeadParamsSchema,
  outputSchema: CreateLeadResultSchema,
  execute: async () => {
    throw new Error(
      "create_lead.execute is not yet implemented. Wire it in the dispatcher (INF-073).",
    );
  },
});

// ============================================================================
// TOOL: create_ticket
// ============================================================================

const CreateTicketParamsSchema = z.object({
  customerName: CustomerNameSchema.describe("Customer's name."),
  customerPhone: CustomerPhoneSchema.describe("Customer's phone for repair status updates."),
  deviceType: z
    .enum(["laptop", "desktop", "printer", "cctv"])
    .describe("Type of device being repaired. Must match one of the supported device types."),
  brandModel: z
    .string()
    .max(100)
    .optional()
    .describe(
      "Brand and model if the customer mentioned it. Example: 'HP Pavilion 14', 'Canon PIXMA G3010'. Omit if not provided.",
    ),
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
      "Inferred urgency: 'high' if business-critical (e.g. shop billing PC down), 'low' if minor inconvenience, 'medium' for most cases.",
    ),
  preferredTime: z
    .string()
    .max(100)
    .optional()
    .describe(
      "If the customer mentioned a preferred drop-off or pickup time, capture it verbatim. Example: 'Saturday afternoon'.",
    ),
  isInstallation: z
    .boolean()
    .default(false)
    .describe(
      "True if this is a new installation request rather than a repair. CCTV installs are usually true; computer repairs are false.",
    ),
});

const CreateTicketResultSchema = z.object({
  success: z.boolean(),
  ticketId: z.string().uuid().optional(),
  message: z
    .string()
    .describe("Human-readable confirmation or error message to pass back to the customer."),
});

export const createTicketTool = tool({
  description: `Record a repair or installation request so Rahul can prepare for the customer's visit.

Call this ONLY when ALL of the following are true:
- The customer has a broken device or installation need
- They have indicated they want to bring it in (or have it serviced)
- You have their name AND phone number
- You have a clear description of the problem (not vague — at least one symptom and the device type)

Before suggesting they drop off the device, offer 2-3 simple things to try at home FIRST when appropriate (e.g. printer offline → restart, check cable; laptop slow → close background apps, check storage). This builds trust by not over-funneling to paid service.

Frame the ticket creation naturally: "Let me note this down so Rahul can prepare. What's the best number to reach you?"

Do NOT call this for general "how do I fix X" questions where the customer isn't yet asking for service.`,
  inputSchema: CreateTicketParamsSchema,
  outputSchema: CreateTicketResultSchema,
  execute: async () => {
    throw new Error(
      "create_ticket.execute is not yet implemented. Wire it in the dispatcher (INF-073).",
    );
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

/**
 * The set of tools registered with the agent.
 *
 * Passed to the Vercel AI SDK's streamText() call via the `tools`
 * parameter. The keys here MUST match the tool names referenced in the
 * system prompt (query_knowledge, search_inventory, create_lead,
 * create_ticket) — the system-prompt.test.ts file enforces this.
 */
export const agentTools = {
  query_knowledge: queryKnowledgeTool,
  search_inventory: searchInventoryTool,
  create_lead: createLeadTool,
  create_ticket: createTicketTool,
} as const;

/**
 * Type-level handle to the tool set. Useful in tests and the
 * dispatcher (INF-073).
 */
export type AgentTools = typeof agentTools;

/**
 * Exported individually so tests and the dispatcher can reference
 * each tool's schemas without unpacking the object.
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
