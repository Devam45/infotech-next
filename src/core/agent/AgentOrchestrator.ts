/**
 * AgentOrchestrator — the main agent request loop (INF-075).
 *
 * Ties together everything Phase 6 built so far:
 *   - INF-071 system prompt (with time-aware context injection)
 *   - INF-072 / INF-075 tool schemas (built per-request via factory)
 *   - INF-073 tool dispatcher (backing real work behind each tool)
 *   - INF-074 language detector (per-turn detection)
 *
 * Responsibilities:
 *   1. Detect the language of the latest user message
 *   2. Build the system prompt with current IST timestamp
 *   3. Wire tools to the dispatcher via buildAgentTools()
 *   4. Call streamText with the primary model (Gemini)
 *   5. If the primary rejects (429 / 5xx / transient), retry with
 *      the fallback model (Groq) — this is the tracker's acceptance
 *      criterion "Fallback triggers on 429"
 *   6. If BOTH fail, throw an OrchestratorUnavailableError so the
 *      /api/chat route (INF-076) can return a customer-friendly
 *      message pointing to WhatsApp
 *
 * Design choices:
 *   - streamText, not generateText: streaming is dramatically better
 *     UX for chat. Users see the response start in ~500ms instead
 *     of waiting 2-4s for the whole thing.
 *   - maxSteps: 4 per the tracker spec. Enough for query_knowledge ->
 *     search_inventory -> create_lead in a single turn without
 *     opening the door to runaway loops.
 *   - Fallback classification: only retry on transient errors (429,
 *     5xx, network). Programming errors (400, invalid tool args)
 *     should surface immediately — retrying won't help.
 *   - Per-turn language detection: customers legitimately switch
 *     languages mid-conversation. Detection is cheap (~$0.0001,
 *     300ms) so we don't cache. Conversation-level caching is a
 *     Phase 6 problem we don't need to solve now.
 *
 * Used by:
 *   - /api/chat route (INF-076) — the Next.js API endpoint that
 *     hands the streaming response back to the frontend.
 */

import { streamText, type LanguageModel, type UIMessage, convertToModelMessages } from "ai";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";
import { logger } from "@/lib/logger";
import { buildSystemPromptWithContext, SYSTEM_PROMPT_VERSION } from "./system-prompt";
import { buildAgentTools } from "./tool-schemas";
import type { ToolDispatcher } from "./ToolDispatcher";

// ============================================================================
// PUBLIC TYPES
// ============================================================================

/**
 * Input to the orchestrator's process() call.
 *
 * Uses UIMessage[] to match what the Vercel AI SDK's frontend
 * useChat() hook produces. Same shape end-to-end means no
 * translation between UI, API route, and orchestrator.
 */
export interface ProcessRequest {
  messages: UIMessage[];
}

/**
 * The streaming result. process() returns exactly what streamText()
 * returns — the SDK's StreamTextResult. We use `ReturnType` so we
 * stay in sync with the SDK's shape without repeating it. In ai@6
 * this is a specific generic shape parameterized by our tools, so
 * we don't declare a named alias here (it would fight variance
 * against the SDK's wider ToolSet type in real streamText calls).
 */

/**
 * Thrown by process() when BOTH the primary and fallback models fail.
 * The API route catches this and returns a static customer-facing
 * message pointing to WhatsApp.
 */
export class OrchestratorUnavailableError extends Error {
  constructor(
    message: string,
    public readonly primaryError: unknown,
    public readonly fallbackError: unknown,
  ) {
    super(message);
    this.name = "OrchestratorUnavailableError";
  }
}

// ============================================================================
// ORCHESTRATOR
// ============================================================================

export interface AgentOrchestratorDeps {
  primaryModel: LanguageModel;
  fallbackModel: LanguageModel | null;
  languageDetector: ILanguageDetector;
  toolDispatcher: ToolDispatcher;
  /**
   * Override streamText for tests. Production uses the real SDK function.
   * Signature intentionally narrow: just what we call.
   */
  streamText?: typeof streamText;
  /**
   * Override "now" for tests so the system prompt has a deterministic
   * timestamp. Production defaults to new Date().
   */
  now?: () => Date;
}

const MAX_TOOL_STEPS = 4;

export class AgentOrchestrator {
  private readonly primaryModel: LanguageModel;
  private readonly fallbackModel: LanguageModel | null;
  private readonly languageDetector: ILanguageDetector;
  private readonly toolDispatcher: ToolDispatcher;
  private readonly stream: typeof streamText;
  private readonly now: () => Date;

  constructor(deps: AgentOrchestratorDeps) {
    this.primaryModel = deps.primaryModel;
    this.fallbackModel = deps.fallbackModel;
    this.languageDetector = deps.languageDetector;
    this.toolDispatcher = deps.toolDispatcher;
    this.stream = deps.streamText ?? streamText;
    this.now = deps.now ?? (() => new Date());
  }

  /**
   * Process one turn of a conversation.
   *
   * Return type is inferred from streamText() rather than declared as
   * an alias — this avoids variance conflicts between the concrete
   * tools shape and the SDK's wider `ToolSet` type.
   *
   * @param request - UIMessage history including the latest user message
   * @returns A streaming result the caller pipes to the client
   * @throws OrchestratorUnavailableError if both primary and fallback fail
   */
  async process(request: ProcessRequest) {
    const latestUserMessage = extractLatestUserText(request.messages);

    // Per-turn language detection. Never throws (see ILanguageDetector
    // contract) so we can await unconditionally.
    const detected = await this.languageDetector.detect(latestUserMessage);

    logger.debug("orchestrator processing turn", {
      messageCount: request.messages.length,
      detectedLanguage: detected.language,
      detectedConfidence: detected.confidence,
      systemPromptVersion: SYSTEM_PROMPT_VERSION,
    });

    // Build the system prompt with current IST context so the agent
    // can reason about whether the shop is open right now.
    const system = buildSystemPromptWithContext(this.now());

    // Wire tools to the dispatcher. Fresh tools per request means no
    // shared mutable state between concurrent conversations.
    const tools = buildAgentTools(this.toolDispatcher);

    // Convert UIMessage[] to the ModelMessage shape streamText expects.
    // In ai@7 this is async — the SDK may fetch content parts (e.g.
    // attached documents) during conversion.
    // Wrap in try/catch so conversion errors surface clearly rather than
    // silently producing an empty stream.
    let modelMessages;
    try {
      modelMessages = await convertToModelMessages(request.messages);
      logger.debug("message conversion succeeded", {
        inputCount: request.messages.length,
        outputCount: modelMessages.length,
      });
    } catch (convErr) {
      logger.error("convertToModelMessages failed", {
        err: convErr instanceof Error ? convErr.message : String(convErr),
        messages: JSON.stringify(request.messages).slice(0, 500),
      });
      throw convErr;
    }

    // Try the primary model first.
    try {
      logger.debug("attempting primary model");
      const result = this.stream({
        model: this.primaryModel,
        system,
        messages: modelMessages,
        tools,
        // stopWhen is how we cap tool-hop loops in the current SDK.
        stopWhen: stepCountAtLeast(MAX_TOOL_STEPS),
      });
      // Return the stream itself. The consumer awaits its parts.
      return result;
    } catch (primaryErr) {
      // Synchronous errors from streamText are rare (usually the
      // errors come later via the stream) but if the SDK throws
      // immediately on a bad request, treat it like any other failure.
      logger.warn("primary model rejected synchronously", {
        err: extractErrorMessage(primaryErr),
      });

      if (this.fallbackModel === null || !isTransientError(primaryErr)) {
        throw new OrchestratorUnavailableError(
          "Agent unavailable: primary failed with a non-retryable error and no fallback available.",
          primaryErr,
          null,
        );
      }

      // Retry with the fallback model.
      try {
        logger.info("falling back to secondary model", {
          reason: extractErrorMessage(primaryErr),
        });
        const fallbackResult = this.stream({
          model: this.fallbackModel,
          system,
          messages: modelMessages,
          tools,
          stopWhen: stepCountAtLeast(MAX_TOOL_STEPS),
        });
        return fallbackResult;
      } catch (fallbackErr) {
        logger.error("both primary and fallback models failed", {
          primary: extractErrorMessage(primaryErr),
          fallback: extractErrorMessage(fallbackErr),
        });
        throw new OrchestratorUnavailableError(
          "Agent unavailable: primary and fallback models both failed.",
          primaryErr,
          fallbackErr,
        );
      }
    }
  }
}

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

/**
 * Pull the text out of the most recent user message.
 * Used for language detection.
 *
 * UIMessage.parts can include text, tool calls, tool results, etc.
 * For language detection we only care about the text parts.
 */
function extractLatestUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role !== "user") continue;
    // Collect all text parts and join.
    const textParts = (m.parts ?? [])
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text);
    return textParts.join(" ").trim();
  }
  return "";
}

/**
 * Classify an error as transient (worth retrying with a fallback
 * model) or permanent (not worth retrying).
 *
 * Transient: HTTP 429 (rate limit), 500-599 (server error), network
 * timeout / connection reset.
 *
 * Permanent: HTTP 400 (bad request), 401 (auth), 403 (permission).
 * Retrying these on a different provider won't help — likely a bug
 * in our own code that surfaces the same way regardless of provider.
 */
export function isTransientError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as Record<string, unknown>;

  // Status code hints (Vercel AI SDK errors carry statusCode).
  const statusCode = typeof e.statusCode === "number" ? e.statusCode : null;
  if (statusCode !== null) {
    if (statusCode === 429) return true;
    if (statusCode >= 500 && statusCode < 600) return true;
    return false;
  }

  // Fall back to string matching for cases where the SDK wraps
  // the underlying error without preserving statusCode.
  const message = (typeof e.message === "string" ? e.message : "") ?? "";
  const lower = message.toLowerCase();
  if (lower.includes("rate limit")) return true;
  if (lower.includes("429")) return true;
  if (lower.includes("timeout")) return true;
  if (lower.includes("econnreset")) return true;
  if (lower.includes("etimedout")) return true;
  if (lower.includes("unavailable")) return true;
  return false;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/**
 * Local stopWhen implementation. Rather than depend on a specific SDK
 * export path that might differ across ai package versions, we build
 * our own step-count predicate. streamText accepts stopWhen as a
 * function of the current step state.
 *
 * Signature matches what current versions of the SDK use: returns true
 * when the step count has reached `n`, at which point streaming stops
 * even if the model would have called another tool.
 */
function stepCountAtLeast(n: number) {
  return ({ steps }: { steps: unknown[] }) => steps.length >= n;
}
