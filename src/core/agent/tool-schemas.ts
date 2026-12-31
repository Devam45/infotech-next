/**
 * Tool schemas for the agent (INF-072, refactored in INF-075).
 *
 * Defines the six tools the model can call during a conversation:
 * query_knowledge, search_inventory, ask_choices, create_lead,
 * create_ticket, check_repair_status.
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
 * Tool names follow the agent-design spec: snake_case.
 * TypeScript identifiers use the JS-friendly camelCase/PascalCase forms.
 *
 * Used by:
 *   - AgentOrchestrator (INF-075) — calls buildAgentTools(dispatcher)
 *     and passes the result to streamText()
 */

import { tool, type JSONValue } from "ai";
import { z } from "zod";
import { publicPriceLabel } from "@/i18n/format";
import { longDate } from "@/lib/shop-closure";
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
    .describe("The question as a search query, in the customer's own words."),
  language: z
    .enum(["en", "hi", "mr"])
    .default("en")
    .describe("Language of the documents to prefer: the customer's language."),
});

export const SearchInventoryParamsSchema = z.object({
  query: z
    .string()
    .min(1)
    .max(300)
    .describe("What they want, e.g. 'gaming laptop with dedicated GPU'."),
  category: z
    .string()
    .optional()
    .describe("Slug if known, e.g. 'laptops', 'printers', 'monitors'; omit to search all."),
  brand: z.string().optional().describe("Only if the customer named one."),
  maxResults: z
    .number()
    .int()
    .min(1)
    .max(10)
    .default(5)
    .describe("How many products to return; 3 is usually enough."),
  compare: z
    .boolean()
    .optional()
    .describe("True when they want products compared: the page shows them side by side."),
});

export const AskChoicesParamsSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().min(1).max(120).describe("One short question."),
        options: z
          .array(z.string().min(1).max(40))
          .min(2)
          // Room above the four asked for: over the limit the provider refuses the whole reply.
          .max(8)
          .describe("Two to four answers to tap, a few words each. No 'other': the page adds it."),
      }),
    )
    .min(1)
    .max(3)
    .describe("Everything you need to know, most important first, in the customer's language."),
});

export const CreateLeadParamsSchema = z.object({
  customerName: CustomerNameSchema.describe(
    'The name the customer gave; ask first if missing, never a placeholder like "Customer".',
  ),
  customerPhone: CustomerPhoneSchema.describe("As the customer wrote it."),
  intent: z
    .string()
    .min(1)
    .max(200)
    .describe("What they want to buy, e.g. 'gaming laptop for college'."),
  requirements: z
    .record(z.string(), z.unknown())
    .default({})
    .describe("Details so far, e.g. budget, useCase, preferredBrand, timeline."),
  suggestedProductId: z
    .string()
    .uuid()
    .optional()
    .describe("Id of the product you recommended (from search_inventory), if any."),
  notes: z.string().max(500).optional().describe("Anything else worth knowing."),
});

export const CreateTicketParamsSchema = z.object({
  customerName: CustomerNameSchema.describe(
    "The name the customer gave; ask first if missing, never a placeholder.",
  ),
  customerPhone: CustomerPhoneSchema.describe("As the customer wrote it."),
  deviceType: z.enum(["laptop", "desktop", "printer", "cctv"]),
  brandModel: z.string().max(100).optional().describe("If mentioned, e.g. 'HP Pavilion 14'."),
  problemDescription: z
    .string()
    .min(10)
    .max(1000)
    .describe("The problem in the customer's words, plus anything they already tried."),
  urgency: z
    .enum(["low", "medium", "high"])
    .default("medium")
    .describe("'high' if business-critical, 'low' if minor, otherwise 'medium'."),
  preferredTime: z.string().max(100).optional().describe("When they want to come, if mentioned."),
  isInstallation: z
    .boolean()
    .default(false)
    .describe("True for a new installation rather than a repair."),
});

export const CheckRepairStatusParamsSchema = z.object({
  reference: z
    .string()
    .min(1)
    .max(40)
    .describe('The booking\'s reference code as the customer gave it, e.g. "T-1A2B3C".'),
  customerPhone: CustomerPhoneSchema.describe("The phone number they booked with."),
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

/** The page shows the questions; the answers come as the customer's next message. */
export const AskChoicesResultSchema = z.object({ shown: z.literal(true) });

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

/** Nothing personal: not the name, phone, problem text or owner's notes. */
export const CheckRepairStatusResultSchema = z.discriminatedUnion("found", [
  z.object({
    found: z.literal(true),
    reference: z.string(),
    kind: z.enum(["repair", "installation"]),
    deviceType: z.enum(["laptop", "desktop", "printer", "cctv"]),
    status: z.enum(["new", "in_progress", "completed", "cancelled"]),
    /** YYYY-MM-DD in the shop's time zone. */
    requestedOn: z.string(),
    updatedOn: z.string(),
  }),
  z.object({
    found: z.literal(false),
    reason: z.enum(["no_match", "invalid_phone", "lookup_failed"]),
  }),
]);

// ============================================================================
// TOOL DESCRIPTIONS (mirror the system prompt's tool-use section)
// ============================================================================

const QUERY_KNOWLEDGE_DESCRIPTION = `Search the shop's knowledge base: specs, buying guidance, troubleshooting, security and backups, computing basics, and the owner's FAQ answers on shop policies (payments, EMI, warranty, returns, turnaround, visiting, CCTV surveys).`;

const SEARCH_INVENTORY_DESCRIPTION = `Search the shop's real product catalog semantically. Results are shown to the customer as product cards.`;

const ASK_CHOICES_DESCRIPTION = `Ask up to three short questions with ready answers the customer taps, to help them choose a product.`;

const CREATE_LEAD_DESCRIPTION = `Record a customer's buying interest for the owner to follow up with current pricing and availability. The owner is notified immediately.`;

const CREATE_TICKET_DESCRIPTION = `Record a laptop, desktop, printer or CCTV repair or installation request for the owner. The owner is notified immediately.`;

const CHECK_REPAIR_STATUS_DESCRIPTION = `Look up the status of a repair or installation the customer already booked in this chat. Needs both the T- reference code and the phone number they booked with.`;

/**
 * What the model reads instead of the status code, which it would repeat to
 * the customer. The shop's number is spelled out where a call is needed: left
 * to find it, the model has given customers their own number to call.
 */
const statusInWords = (shopPhone = "") => ({
  new: "request received; work has not started yet",
  in_progress: "being worked on",
  completed: `work finished; before coming to collect, call the shop on ${shopPhone}`,
  cancelled: "request cancelled",
});

/**
 * What to do with a result, sent along with it. In the system prompt these
 * lines cost every call of every chat about 350 tokens.
 */
const captureNext = (
  output: { success: true } | { success: false; reason: "invalid_phone" | "save_failed" },
  { owner = "the owner", shopPhone = "" }: ToolContext,
  more = "",
) =>
  output.success
    ? `Confirm warmly in the customer's language, mention the reference code, and say ${owner} will contact them, matching the live open/closed status.${more}`
    : output.reason === "invalid_phone"
      ? "Ask for a 10-digit mobile number again."
      : `Nothing was saved. Apologize once and give the WhatsApp number ${shopPhone} so nothing is lost.`;

const statusNext = (
  output: z.infer<typeof CheckRepairStatusResultSchema>,
  { owner = "the owner", shopPhone = "" }: ToolContext,
) => {
  if (output.found)
    return `Tell them the status and the date it was last updated, in plain words in their language. You know nothing else, so never guess a finish date, cost, cause or reason: for those, ${owner} on ${shopPhone}.`;
  if (output.reason === "no_match")
    return `Say no booking was found for that code and number together, without saying which is wrong; ask them to check both, and give ${shopPhone} (repairs handed over at the counter aren't listed here).`;
  if (output.reason === "invalid_phone") return "Ask for a 10-digit mobile number again.";
  return `Apologize once and give the WhatsApp number ${shopPhone}.`;
};

/** A guide as the model reads it: its title and text, not how it was found. */
export const guidesForModel = (output: z.infer<typeof QueryKnowledgeResultSchema>) =>
  ({
    guides: output.chunks.map(({ docTitle, content }) => ({ title: docTitle, text: content })),
  }) as JSONValue;

const UNKNOWN_PRICE = "unknown, not even a range";

/**
 * What the model reads instead of null prices. Given a bare null and a customer
 * who insisted, it made up "₹71,999 – ₹78,499", or called the laptop "within
 * your budget".
 */
const unknownPriceNote = (shopPhone = "") =>
  `The shop hasn't given you any price for the products marked unknown, not even a rough one. Give no figure for them and don't compare their cost. If the customer gave a budget, begin by saying you can't tell which of these fit it because you don't have their prices; the shop gives them on WhatsApp or a call to ${shopPhone}.`;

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
      execute: async (args) => dispatcher.queryKnowledge(args, context),
      toModelOutput: ({ output }) => ({ type: "json", value: guidesForModel(output) }),
    }),
    search_inventory: tool({
      description: SEARCH_INVENTORY_DESCRIPTION,
      inputSchema: SearchInventoryParamsSchema,
      outputSchema: SearchInventoryResultSchema,
      execute: async (args) => dispatcher.searchInventory(args, context),
      toModelOutput: ({ output }) => {
        // Picture, address and score are for the page.
        const products = output.products.map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          model: p.model,
          category: p.category,
          condition: p.condition,
          inStock: p.inStock,
          specs: p.specs,
          price: publicPriceLabel(p.priceMin, p.priceMax, "en", {
            onRequest: UNKNOWN_PRICE,
            approx: "around {price}",
          }),
        }));
        const unknown = products.some((p) => p.price === UNKNOWN_PRICE);
        return {
          type: "json",
          value: {
            products,
            ...(unknown && { priceNote: unknownPriceNote(context.shopPhone) }),
          } as JSONValue,
        };
      },
    }),
    ask_choices: tool({
      description: ASK_CHOICES_DESCRIPTION,
      inputSchema: AskChoicesParamsSchema,
      outputSchema: AskChoicesResultSchema,
      execute: async () => ({ shown: true as const }),
    }),
    create_lead: tool({
      description: CREATE_LEAD_DESCRIPTION,
      inputSchema: CreateLeadParamsSchema,
      outputSchema: CreateLeadResultSchema,
      execute: async (args) => dispatcher.createLead(args, context),
      toModelOutput: ({ output }) => ({
        type: "json",
        value: { ...output, next: captureNext(output, context) },
      }),
    }),
    create_ticket: tool({
      description: CREATE_TICKET_DESCRIPTION,
      inputSchema: CreateTicketParamsSchema,
      outputSchema: CreateTicketResultSchema,
      execute: async (args) => dispatcher.createTicket(args, context),
      toModelOutput: ({ output }) => ({
        type: "json",
        value: {
          ...output,
          next: captureNext(
            output,
            context,
            " Add that they can ask you here for its status any time with that code and their number.",
          ),
        },
      }),
    }),
    check_repair_status: tool({
      description: CHECK_REPAIR_STATUS_DESCRIPTION,
      inputSchema: CheckRepairStatusParamsSchema,
      outputSchema: CheckRepairStatusResultSchema,
      execute: async (args) => dispatcher.checkRepairStatus(args, context),
      toModelOutput: ({ output }) => ({
        type: "json",
        value: {
          ...output,
          ...(output.found && {
            status: statusInWords(context.shopPhone)[output.status],
            requestedOn: longDate(output.requestedOn),
            updatedOn: longDate(output.updatedOn),
          }),
          next: statusNext(output, context),
        },
      }),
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
  ask_choices: AskChoicesParamsSchema,
  create_lead: CreateLeadParamsSchema,
  create_ticket: CreateTicketParamsSchema,
  check_repair_status: CheckRepairStatusParamsSchema,
} as const;

export const toolResultSchemas = {
  query_knowledge: QueryKnowledgeResultSchema,
  search_inventory: SearchInventoryResultSchema,
  ask_choices: AskChoicesResultSchema,
  create_lead: CreateLeadResultSchema,
  create_ticket: CreateTicketResultSchema,
  check_repair_status: CheckRepairStatusResultSchema,
} as const;
