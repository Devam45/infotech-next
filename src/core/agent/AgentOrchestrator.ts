/**
 * AgentOrchestrator — the main agent request loop.
 *
 * Per turn:
 *   1. Detect the customer's language and the repair they mean (LLM
 *      classifier), look the message up in the shop's guides, score it
 *      for prompt injection, and load the shop settings — in parallel.
 *      A flagged message still gets an answer (the guard also flags
 *      ordinary corrections like "ignore my last message"), but the prompt
 *      warns the model and the lead/ticket tools are off for that turn, so
 *      an injection can never trigger an action.
 *   2. Resolve the reply language: the detector's answer when confident,
 *      otherwise the language the customer chose in the site UI.
 *   3. Build the system prompt from settings + live context (time, open
 *      status, language).
 *   4. Wire the tools to the dispatcher with this chat's conversation id,
 *      so captured leads/tickets link back to the transcript.
 *      The guides found in step 1 stand in the conversation as if the
 *      model had asked for them, so one call can answer: a second one
 *      would go over the main model's free tokens for that minute.
 *   5. Stream the reply with a bounded multi-step tool loop.
 *
 * Provider resilience lives BELOW this class: the injected `model` is
 * wrapped with withModelFallback(), which transparently switches
 * providers on 429/5xx/network failures before any token reaches the
 * customer — including failures that arrive asynchronously inside the
 * stream. The orchestrator therefore only handles failures that happen
 * while setting up the call.
 */

import { randomUUID } from "node:crypto";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  hasToolCall,
  pruneMessages,
  smoothStream,
  stepCountIs,
  streamText,
  type LanguageModel,
  type ModelMessage,
  type UIMessage,
  type UIMessageStreamWriter,
} from "ai";
import type {
  DetectedLanguage,
  ILanguageDetector,
  RepairRef,
  SupportedLanguage,
} from "@/ports/ILanguageDetector";
import type { ShopSettings } from "@/ports/types";
import { logger } from "@/lib/logger";
import { buildSystemPrompt, SYSTEM_PROMPT_VERSION } from "./system-prompt";
import type { IInjectionGuard } from "@/ports/IInjectionGuard";
import { replyText } from "./reply-text";
import { buildAgentTools, guidesForModel } from "./tool-schemas";
import type { QueryKnowledgeResult, ToolDispatcher } from "./ToolDispatcher";
import type { TurnMetricsCollector } from "./turn-metrics";
import type { ShopClosure } from "@/lib/shop-closure";

// ============================================================================
// PUBLIC TYPES
// ============================================================================

export interface ProcessRequest {
  messages: UIMessage[];
  /** conversations.id for this chat session (null if persistence is down). */
  conversationId: string | null;
  /** The site language the customer selected; used when detection is unsure. */
  localeHint?: SupportedLanguage;
  abortSignal?: AbortSignal;
  /** Receives timing, model, token and tool data for this turn. */
  metrics?: TurnMetricsCollector;
  /** Language already detected for this message (skips a second detection). */
  detectedLanguage?: DetectedLanguage;
  /** The owner is updating prices (PRICES_ON_REQUEST): the agent sees none and quotes none. */
  pricesOnRequest?: boolean;
  /** Temporary closure (SHOP_CLOSURE); the prompt announces it until its last day ends. */
  closure?: ShopClosure | null;
}

/** Options the chat route passes when turning a reply into an HTTP stream. */
export interface ReplyStreamOptions {
  originalMessages: UIMessage[];
  sendReasoning?: boolean;
  generateMessageId: () => string;
  onEnd: (event: {
    messages: UIMessage[];
    isAborted: boolean;
    responseMessage: UIMessage;
  }) => void | PromiseLike<void>;
  onError: (error: unknown) => string;
}

/** A streamed agent reply (single- or multi-agent). */
export interface AgentReply {
  toUIMessageStreamResponse(options: ReplyStreamOptions): Response;
  /** Consume the reply: full text, tools used and what they returned (evals, experiments). */
  collect(): Promise<CollectedReply>;
}

export interface CollectedReply {
  text: string;
  tools: string[];
  toolResults: { tool: string; output: unknown }[];
}

export interface AgentTurn {
  result: AgentReply;
  language: SupportedLanguage;
  promptVersion: string;
  agentMode: "single" | "multi";
  /**
   * Specialist path that handled the turn, e.g. "sales" or "sales>repair"
   * (multi-agent; final once the reply has ended). Null for single-agent.
   */
  agentRoute: () => string | null;
}

/** Everything a turn needs before any model streams (shared by both modes). */
export interface PreparedTurn {
  language: { language: SupportedLanguage; confidence: number };
  system: string;
  tools: ReturnType<typeof buildAgentTools>;
  /** Tools the model may call this turn (all of them unless the message was flagged). */
  allowedTools: AgentToolName[];
  modelMessages: ModelMessage[];
  latestUserText: string;
  /** Prompt-injection probability for the latest message; null = guard unavailable. */
  injectionScore: number | null;
  ahead: LookedUpAhead;
}

/** What is known about the message before the model starts. */
export interface LookedUpAhead {
  /** The machine part to show; null when the message isn't about a repair, or it is on screen already. */
  repair: RepairRef | null;
  /** The guides' answer, in the form of the query_knowledge call that would have fetched it. */
  guides: {
    toolCallId: string;
    input: { query: string; language: SupportedLanguage };
    output: QueryKnowledgeResult;
  } | null;
}

export type AgentToolName = keyof ReturnType<typeof buildAgentTools>;

/**
 * Thrown by process() when the agent cannot even start a reply
 * (settings unavailable, malformed history, SDK setup failure).
 * The API route turns this into a friendly "message us on WhatsApp" reply.
 */
export class OrchestratorUnavailableError extends Error {
  constructor(
    message: string,
    public readonly cause: unknown,
  ) {
    super(message);
    this.name = "OrchestratorUnavailableError";
  }
}

export interface AgentOrchestratorDeps {
  /** Chat model, already wrapped with provider fallback. */
  model: LanguageModel;
  languageDetector: ILanguageDetector;
  /** Prompt-injection guard for customer messages. Optional; failures are tolerated. */
  injectionGuard?: IInjectionGuard;
  /** Guard score at or above which a message is treated as an injection attempt. */
  injectionThreshold?: number;
  toolDispatcher: ToolDispatcher;
  getShopSettings: () => Promise<ShopSettings>;
  /** Published FAQs for the prompt. Optional; failures are tolerated. */
  getFaqs?: () => Promise<Array<{ question: string; answer: string }>>;
  /** Override streamText for tests. */
  streamText?: typeof streamText;
  /** Override "now" for deterministic prompts in tests. */
  now?: () => Date;
  /** Most recent messages sent to the model (older ones are dropped). */
  historyWindow?: number;
}

/** Upper bound on model steps per turn (tool calls + final answer). */
export const MAX_AGENT_STEPS = 5;

/** Default number of recent chat messages sent to the model. */
export const DEFAULT_HISTORY_WINDOW = 16;

/** Default guard score at or above which a message counts as an injection attempt. */
export const DEFAULT_INJECTION_THRESHOLD = 0.9;

/** Ends a turn: enough steps, or the customer has questions to answer first. */
export const TURN_ENDS = [stepCountIs(MAX_AGENT_STEPS), hasToolCall("ask_choices")];

/**
 * How the chat model is called. Little thinking (models without the setting
 * ignore it) and words a few milliseconds apart: with the defaults an answer
 * of a hundred words was finished more than a second after the model was.
 * Once the stock was searched the answer is about the products, and with the
 * guides still in it that call would go over the free tokens of the minute.
 * The temperature is low because the providers' default of 1 now and then
 * skipped a lookup or a shop rule on a question it got right the other times.
 */
export const CHAT_CALL = {
  temperature: 0.2,
  providerOptions: { groq: { reasoningEffort: "low" } },
  experimental_transform: smoothStream({ chunking: "word", delayInMs: 3 }),
  prepareStep: ({
    steps,
    messages,
  }: {
    steps: ReadonlyArray<{ toolCalls: ReadonlyArray<{ toolName: string }> }>;
    messages: ModelMessage[];
  }) =>
    steps.some((step) => step.toolCalls.some((call) => call.toolName === "search_inventory"))
      ? { messages: withoutGuides(messages) }
      : undefined,
} as const;

/** Tools with side effects, withheld for a turn whose message was flagged. */
const WRITE_TOOLS: readonly AgentToolName[] = ["create_lead", "create_ticket"];

/** Below this detector confidence, prefer the customer's UI language. */
const LANGUAGE_CONFIDENCE_THRESHOLD = 0.5;

// ============================================================================
// ORCHESTRATOR
// ============================================================================

export class AgentOrchestrator {
  private readonly stream: typeof streamText;
  private readonly now: () => Date;

  constructor(private readonly deps: AgentOrchestratorDeps) {
    this.stream = deps.streamText ?? streamText;
    this.now = deps.now ?? (() => new Date());
  }

  /**
   * Detect the language, load shop context and build the prompt, tools and
   * model messages. Shared by the single- and multi-agent orchestrators.
   * @throws OrchestratorUnavailableError when the turn cannot start.
   */
  async prepare(request: ProcessRequest): Promise<PreparedTurn> {
    const latestUserText = extractLatestUserText(request.messages);
    const detecting = Promise.resolve(
      request.detectedLanguage ?? this.deps.languageDetector.detect(latestUserText),
    );

    let guides: QueryKnowledgeResult | null;
    let settings: ShopSettings;
    let detected: DetectedLanguage;
    let faqs: Array<{ question: string; answer: string }>;
    let injectionScore: number | null;
    try {
      [detected, guides, settings, faqs, injectionScore] = await Promise.all([
        detecting,
        latestUserText
          ? this.deps.toolDispatcher.guidesFor(
              latestUserText,
              detecting.then((d) => resolveLanguage(d, request.localeHint).language),
              { conversationId: request.conversationId, pricesOnRequest: request.pricesOnRequest },
            )
          : null,
        this.deps.getShopSettings(),
        // FAQs enrich answers but are not essential — never fail the turn.
        (this.deps.getFaqs?.() ?? Promise.resolve([])).catch((err: unknown) => {
          logger.warn("FAQs unavailable for prompt", {
            err: err instanceof Error ? err.message : String(err),
          });
          return [];
        }),
        // The guard never throws: null means it was unavailable.
        this.deps.injectionGuard?.score(latestUserText) ?? Promise.resolve(null),
      ]);
    } catch (err) {
      throw new OrchestratorUnavailableError("Shop settings unavailable", err);
    }

    const injectionSuspected =
      injectionScore !== null &&
      injectionScore >= (this.deps.injectionThreshold ?? DEFAULT_INJECTION_THRESHOLD);
    if (injectionSuspected) {
      // Score only: the message text may hold personal data.
      logger.warn("prompt injection suspected", {
        conversationId: request.conversationId,
        score: injectionScore,
      });
    }

    const language = resolveLanguage(detected, request.localeHint);

    logger.debug("orchestrator processing turn", {
      messageCount: request.messages.length,
      detectedLanguage: detected.language,
      detectedConfidence: detected.confidence,
      replyLanguage: language.language,
      systemPromptVersion: SYSTEM_PROMPT_VERSION,
    });

    const tools = buildAgentTools(this.deps.toolDispatcher, {
      conversationId: request.conversationId,
      pricesOnRequest: request.pricesOnRequest,
      timeZone: settings.time_zone,
      shopPhone: settings.phone_mobile,
      owner: settings.owner_name.split(" ")[0],
    });
    // Questions to tap are for someone who is choosing: offered with any other
    // message, the model asked them instead of answering.
    const askChoices = !detected.need || detected.need === "choosing";
    const allowedTools = (Object.keys(tools) as AgentToolName[]).filter(
      (name) =>
        (!injectionSuspected || !WRITE_TOOLS.includes(name)) &&
        (askChoices || name !== "ask_choices"),
    );
    // Guides only where a guide holds the answer. With them already there, the
    // model took them for all the shop knows: it said it had no price, or sent
    // the customer to the owner about a repair, without looking either up.
    if (detected.need && detected.need !== "other") guides = null;

    try {
      const window = windowMessages(
        request.messages,
        this.deps.historyWindow ?? DEFAULT_HISTORY_WINDOW,
      );
      const ahead: LookedUpAhead = {
        repair: newRepair(request.messages, detected.repair),
        guides: guides && {
          // Nine letters and digits: the one form every provider accepts.
          toolCallId: randomUUID().replaceAll("-", "").slice(0, 9),
          input: { query: latestUserText, language: language.language },
          output: guides,
        },
      };
      if (guides) request.metrics?.lookUp("query_knowledge");
      const modelMessages = [
        // Earlier answers already say what their guides said.
        ...withoutGuides(await convertToModelMessages(window, { tools })),
        ...guidesAsToolCall(ahead),
      ];
      const system = buildSystemPrompt({
        settings,
        now: this.now(),
        language: language.language,
        languageConfidence: language.confidence,
        romanized: language.romanized,
        faqs,
        injectionSuspected,
        askChoices,
        pricesOnRequest: request.pricesOnRequest,
        closure: request.closure,
      });
      return {
        language,
        system,
        tools,
        allowedTools,
        modelMessages,
        latestUserText,
        injectionScore,
        ahead,
      };
    } catch (err) {
      throw new OrchestratorUnavailableError("Could not prepare the conversation", err);
    }
  }

  /** Single-agent turn: one agent with every tool. */
  async process(request: ProcessRequest): Promise<AgentTurn> {
    const prepared = await this.prepare(request);
    try {
      const result = this.stream({
        model: this.deps.model,
        system: prepared.system,
        messages: prepared.modelMessages,
        tools: prepared.tools,
        activeTools: prepared.allowedTools,
        stopWhen: TURN_ENDS,
        ...CHAT_CALL,
        // The model-fallback chain is the retry strategy. An SDK retry after
        // every model failed would wait out the provider's cooldown (often
        // 30s+) while the customer stares at a spinner; failing fast lets
        // the route show the WhatsApp/phone fallback instead.
        maxRetries: 0,
        abortSignal: request.abortSignal,
        telemetry: { functionId: "chat.turn" },
        ...(request.metrics && {
          onChunk: request.metrics.onChunk,
          onStepEnd: request.metrics.onStepEnd,
          onError: request.metrics.onError,
          onAbort: request.metrics.onAbort,
        }),
      });
      return {
        result: {
          toUIMessageStreamResponse: (options) =>
            createUIMessageStreamResponse({
              stream: createUIMessageStream({
                originalMessages: options.originalMessages,
                generateId: options.generateMessageId,
                onEnd: options.onEnd,
                onError: options.onError,
                execute: ({ writer }) => {
                  writer.write({ type: "start" });
                  writeAhead(writer, prepared.ahead);
                  writer.merge(
                    result.toUIMessageStream({
                      sendStart: false,
                      sendReasoning: options.sendReasoning ?? false,
                      onError: options.onError,
                    }),
                  );
                },
              }),
            }),
          collect: async () => {
            await result.consumeStream();
            const steps = await result.steps;
            return withAhead(prepared.ahead, {
              text: replyText(await result.text, steps),
              tools: steps.flatMap((st) => st.toolCalls.map((c) => c.toolName)),
              toolResults: steps.flatMap((st) =>
                st.toolResults.map((r) => ({ tool: r.toolName, output: r.output })),
              ),
            });
          },
        },
        language: prepared.language.language,
        promptVersion: SYSTEM_PROMPT_VERSION,
        agentMode: "single",
        agentRoute: () => null,
      };
    } catch (err) {
      logger.error("agent could not start a reply", {
        err: err instanceof Error ? err.message : String(err),
      });
      throw new OrchestratorUnavailableError("Agent could not start a reply", err);
    }
  }
}

// ============================================================================
// HELPERS
// ============================================================================

export function resolveLanguage(
  detected: DetectedLanguage,
  hint: SupportedLanguage | undefined,
): DetectedLanguage {
  if (detected.confidence >= LANGUAGE_CONFIDENCE_THRESHOLD || !hint) return detected;
  return { language: hint, confidence: LANGUAGE_CONFIDENCE_THRESHOLD };
}

/**
 * The most recent `size` messages, starting at a customer message so the
 * model never sees an answer without its question. Older turns are
 * dropped to bound prompt size (tokens) on long chats.
 */
export function windowMessages(messages: UIMessage[], size: number): UIMessage[] {
  if (messages.length <= size) return messages;
  let start = messages.length - size;
  while (start < messages.length - 1 && messages[start]!.role !== "user") start++;
  return messages.slice(start);
}

/** The repair to show, unless the last machine shown in this chat is already open there. */
function newRepair(messages: UIMessage[], repair: RepairRef | null | undefined): RepairRef | null {
  if (!repair) return null;
  const shown = messages.flatMap((m) => m.parts ?? []).findLast((p) => p.type === "data-repair");
  const last = (shown as { data?: Partial<RepairRef> } | undefined)?.data;
  return last?.device === repair.device && last.job === repair.job ? null : repair;
}

function withoutGuides(messages: ModelMessage[]): ModelMessage[] {
  return pruneMessages({
    messages,
    toolCalls: [{ type: "all", tools: ["query_knowledge"] }],
  });
}

function guidesAsToolCall({ guides }: LookedUpAhead): ModelMessage[] {
  if (!guides) return [];
  const { toolCallId, input, output } = guides;
  const call = { toolCallId, toolName: "query_knowledge" };
  return [
    { role: "assistant", content: [{ type: "tool-call", ...call, input }] },
    {
      role: "tool",
      content: [
        { type: "tool-result", ...call, output: { type: "json", value: guidesForModel(output) } },
      ],
    },
  ];
}

/** The machine and the guides on the customer's screen, ahead of the answer. */
export function writeAhead(writer: UIMessageStreamWriter, { repair, guides }: LookedUpAhead): void {
  if (repair) writer.write({ type: "data-repair", data: repair });
  if (!guides) return;
  const { toolCallId, input, output } = guides;
  writer.write({ type: "start-step" });
  writer.write({ type: "tool-input-available", toolCallId, toolName: "query_knowledge", input });
  writer.write({ type: "tool-output-available", toolCallId, output });
  writer.write({ type: "finish-step" });
}

/** A collected reply with the lookup it was built on, each tool named once. */
export function withAhead({ guides }: LookedUpAhead, reply: CollectedReply): CollectedReply {
  const ahead = guides ? [{ tool: "query_knowledge", output: guides.output }] : [];
  return {
    text: reply.text,
    tools: [...new Set([...ahead.map((a) => a.tool), ...reply.tools])],
    toolResults: [...ahead, ...reply.toolResults],
  };
}

/** Concatenate the text parts of the most recent user message. */
export function extractLatestUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]!;
    if (m.role !== "user") continue;
    return (m.parts ?? [])
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join(" ")
      .trim();
  }
  return "";
}
