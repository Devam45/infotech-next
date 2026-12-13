/**
 * POST /api/chat — the customer-facing chat endpoint.
 *
 * Request lifecycle (order matters — cheapest checks first):
 *   1. Burst limit per IP            — anti-spam, runs before body parsing
 *   2. Body validation (Zod)
 *   3. Hourly quotas                 — per chat session and per IP
 *   4. Ensure a conversation row     — so captured leads/tickets link to it
 *   5. AgentOrchestrator → streamed reply (provider failover happens
 *      inside the model layer)
 *   6. On stream end, persist the canonical transcript server-side and
 *      record the turn's metrics (chat_turns — every outcome, including
 *      failures and the offline fallback; see kpi-definitions.md)
 *
 * Failure modes:
 *   - Rate limit exceeded            -> 429 JSON with Retry-After
 *   - Malformed body                 -> 400 JSON
 *   - Agent cannot start             -> streamed "please WhatsApp us" message
 *                                       using the shop's configured number
 *   - Anything unexpected            -> 500 JSON
 *
 * Runtime: Node.js (Supabase adapters need full Node APIs).
 */

import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { container } from "@/infrastructure/container";
import {
  OrchestratorUnavailableError,
  extractLatestUserText,
  resolveLanguage,
} from "@/core/agent/AgentOrchestrator";
import { assignAgentMode } from "@/core/agent/agent-mode";
import { env } from "@/infrastructure/env";
import { flushTracesLater, startTurnTrace } from "@/infrastructure/observability/tracing";
import type { DetectedLanguage } from "@/ports/ILanguageDetector";
import { waitUntil } from "@vercel/functions";
import { TurnMetricsCollector } from "@/core/agent/turn-metrics";
import { userTurnIndex, type RecordTurnInput } from "@/core/services/AnalyticsService";
import type { IRateLimiter } from "@/ports/IRateLimiter";
import { getDictionary } from "@/i18n/dictionaries";
import { LOCALES, type Locale } from "@/i18n/config";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { logger } from "@/lib/logger";
import { extractClientIp } from "@/lib/http-utils";
import { SESSION_ID_PATTERN } from "@/lib/session-id";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { screenAnswer } from "@/core/services/answer-screening";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Multi-step tool loops can take a while; give the function headroom.
export const maxDuration = 60;

// ============================================================================
// REQUEST VALIDATION
// ============================================================================

const RequestBodySchema = z
  .object({
    // Chat session id from useChat — stable per browser, stored in localStorage.
    id: z.string().regex(SESSION_ID_PATTERN),
    messages: z
      .array(
        z
          .object({
            id: z.string(),
            role: z.enum(["user", "assistant", "system"]),
            parts: z.array(z.unknown()).optional(),
          })
          .passthrough(),
      )
      .min(1)
      .max(100),
    locale: z.enum(LOCALES as unknown as [Locale, ...Locale[]]).optional(),
  })
  .passthrough();

// ============================================================================
// HELPERS
// ============================================================================

function tooManyRequests(retryAfterMs: number, limit: number): NextResponse {
  const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
  return NextResponse.json(
    { error: "Too many requests", code: "rate_limited", retryAfterSeconds },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": "0",
      },
    },
  );
}

async function checkLimit(limiter: IRateLimiter, key: string, label: string) {
  const result = await limiter.check(key);
  if (!result.allowed) logger.info("chat rate limit hit", { limiter: label });
  return result;
}

/**
 * "Please WhatsApp us at {phone}": the escape hatch when the AI is down, or
 * (worded differently) while the owner has paused the assistant.
 */
async function offlineText(locale: Locale, reason: OfflineReason): Promise<string> {
  let phone = "";
  try {
    phone = formatIndianPhoneForDisplay((await container.shopSettingsService.get()).phone_mobile);
  } catch {
    // Settings unavailable too — the message still points to WhatsApp.
  }
  const chat = getDictionary(locale).chat;
  return (reason === "paused" ? chat.paused : chat.offline).replace("{phone}", phone).trim();
}

type OfflineReason = "paused" | "unavailable";

/**
 * A one-message stream so the chat UI renders the fallback naturally. The
 * `fallback` metadata tells the UI no AI wrote it (no AI label, no 👍/👎).
 */
async function offlineResponse(
  locale: Locale,
  messageId: string,
  reason: OfflineReason,
): Promise<Response> {
  const text = await offlineText(locale, reason);
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({ type: "start", messageId, messageMetadata: { fallback: true } });
      writer.write({ type: "text-start", id: "offline" });
      writer.write({ type: "text-delta", id: "offline", delta: text });
      writer.write({ type: "text-end", id: "offline" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/** Stream a cached answer exactly like a normal one-message reply. */
function cachedAnswerResponse(params: {
  answer: string;
  messageId: string;
  originalMessages: UIMessage[];
  onEnd: (event: { messages: UIMessage[] }) => Promise<void>;
}): Response {
  const stream = createUIMessageStream({
    originalMessages: params.originalMessages,
    generateId: () => params.messageId,
    onEnd: params.onEnd,
    execute: ({ writer }) => {
      writer.write({ type: "start", messageId: params.messageId });
      writer.write({ type: "text-start", id: "cached" });
      writer.write({ type: "text-delta", id: "cached", delta: params.answer });
      writer.write({ type: "text-end", id: "cached" });
      writer.write({ type: "finish" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/** Text parts of a reply, joined. */
function messageText(message: UIMessage): string {
  return (message.parts ?? [])
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n\n")
    .trim();
}

/** Keep the serverless function alive for background work after the response. */
function runAfterResponse(work: Promise<unknown>): void {
  const safe = work.catch(() => undefined);
  try {
    waitUntil(safe);
  } catch {
    void safe;
  }
}

// ============================================================================
// ROUTE HANDLER
// ============================================================================

export async function POST(req: NextRequest): Promise<Response> {
  // Timing starts on arrival, so latency includes everything we do.
  const metrics = new TurnMetricsCollector();

  // 1. Burst limit — before body parsing, so malformed spam is cheap.
  const ip = extractClientIp(req);
  const burst = await checkLimit(container.chatBurstLimiter, ip, "burst");
  if (!burst.allowed) return tooManyRequests(burst.retryAfterMs, burst.limit);

  // 2. Parse and validate the body.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body", code: "invalid_request" },
      { status: 400 },
    );
  }
  const parsed = RequestBodySchema.safeParse(body);
  if (!parsed.success) {
    logger.warn("chat request rejected: invalid body shape", {
      issues: parsed.error.issues.slice(0, 5),
    });
    return NextResponse.json(
      { error: "Invalid request body", code: "invalid_request", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const { id: sessionId, locale = "en" } = parsed.data;
  const messages = parsed.data.messages as unknown as UIMessage[];

  // 3. Hourly quotas.
  const perSession = await checkLimit(container.chatSessionLimiter, sessionId, "session-hourly");
  if (!perSession.allowed) return tooManyRequests(perSession.retryAfterMs, perSession.limit);
  const perIp = await checkLimit(container.chatIpHourlyLimiter, ip, "ip-hourly");
  if (!perIp.allowed) return tooManyRequests(perIp.retryAfterMs, perIp.limit);

  // 4. Owner's kill switch (Settings → AI assistant): while paused, no model
  //    calls at all. Unreadable settings keep the assistant on, as before.
  const assistantOn = await container.shopSettingsService.get().then(
    (s) => s.assistant_enabled !== false,
    () => true,
  );
  if (!assistantOn) {
    logger.info("chat paused by owner");
    return offlineResponse(locale, randomUUID(), "paused");
  }

  // 5. Conversation row (null if the DB is unavailable — chat still works).
  const [conversation, streamErrorText] = await Promise.all([
    container.conversationService.ensureSession(sessionId, locale),
    // Shown if every model fails mid-reply (settings are cached, so cheap).
    offlineText(locale, "unavailable"),
  ]);

  // Fields shared by every chat_turns row for this request.
  const agentMode = assignAgentMode(env.AGENT_MODE, sessionId);
  const turn: Omit<RecordTurnInput, "messageId" | "language" | "promptVersion" | "metrics"> = {
    sessionId,
    conversationId: conversation?.id ?? null,
    turnIndex: userTurnIndex(messages),
    locale,
    agentMode,
  };
  // Server-generated reply id: sent to the browser in the stream's start
  // chunk, so 👍/👎 on the answer can be joined to this turn.
  const messageId = randomUUID();
  const latestText = extractLatestUserText(messages);

  // One trace per turn (no-op without Langfuse keys): every model call,
  // tool call and embedding below becomes part of it.
  const trace = await startTurnTrace({
    name: "chat-turn",
    sessionId: conversation?.id ?? sessionId,
    tags: [`locale:${locale}`, `mode:${agentMode}`],
    metadata: { turnIndex: String(turn.turnIndex), locale, agentMode },
  });
  const finishTrace = (summary: Record<string, unknown>) => {
    trace.end(summary);
    flushTracesLater();
  };

  // 5a. Semantic cache — only for the first message of a chat (no earlier
  //     context the answer could depend on). Language is detected once and
  //     reused by the agent on a miss.
  let detectedLanguage: DetectedLanguage | undefined;
  if (turn.turnIndex === 0 && container.semanticCache.enabled && latestText) {
    const cached = await trace.run(async () => {
      detectedLanguage = await container.languageDetector.detect(latestText);
      // Cached answers are stored per language, not per script: Hinglish gets its own reply.
      if (detectedLanguage.romanized) return null;
      const language = resolveLanguage(detectedLanguage, locale).language;
      const hit = await container.semanticCache.lookup(latestText, language);
      return hit ? { hit, language } : null;
    });
    if (cached) {
      metrics.onChunk({ chunk: { type: "text-delta" } });
      return cachedAnswerResponse({
        answer: cached.hit.answer,
        messageId,
        originalMessages: messages,
        onEnd: async ({ messages: finalMessages }) => {
          const finished = metrics.finish();
          await Promise.all([
            conversation
              ? container.conversationService.saveTranscript(
                  conversation.id,
                  finalMessages,
                  cached.language,
                )
              : undefined,
            container.analytics.recordTurn({
              ...turn,
              messageId,
              language: cached.language,
              promptVersion: null,
              cacheHit: true,
              traceId: trace.traceId,
              agentMode: null,
              metrics: { ...finished, modelId: "cache:semantic", modelsUsed: ["cache:semantic"] },
            }),
          ]);
          finishTrace({ outcome: "answered", cacheHit: true, similarity: cached.hit.similarity });
        },
      });
    }
  }

  // 5b. Run the agent (single- or multi-agent, per AGENT_MODE).
  try {
    const orchestrator =
      agentMode === "multi" ? container.multiAgentOrchestrator : container.agentOrchestrator;
    const { result, language, promptVersion, agentRoute } = await trace.run(() =>
      orchestrator.process({
        messages,
        conversationId: conversation?.id ?? null,
        localeHint: locale,
        abortSignal: req.signal,
        metrics,
        detectedLanguage,
        pricesOnRequest: env.PRICES_ON_REQUEST,
        closure: SHOP_CLOSURE,
      }),
    );

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      sendReasoning: false,
      generateMessageId: () => messageId,
      // 6. Persist the canonical history and the turn's metrics. Awaited
      //    inside the stream's flush, so both complete before the function
      //    is torn down. Runs for every outcome, including errors/aborts.
      onEnd: async ({ messages: finalMessages, isAborted, responseMessage }) => {
        const finished = metrics.finish({ aborted: isAborted });
        await Promise.all([
          conversation
            ? container.conversationService.saveTranscript(conversation.id, finalMessages, language)
            : undefined,
          container.analytics.recordTurn({
            ...turn,
            messageId: responseMessage.id || messageId,
            language,
            promptVersion,
            traceId: trace.traceId,
            agentRoute: agentRoute(),
            metrics: finished,
          }),
        ]);
        finishTrace({ outcome: finished.outcome, tools: finished.tools, route: agentRoute() });

        // After the response (never delaying the customer): screen the
        // answer with the safeguard, and offer a first-turn answer to the
        // cache only once it has passed.
        if (finished.outcome === "answered") {
          const answer = messageText(responseMessage);
          runAfterResponse(
            screenAnswer(
              {
                question: latestText,
                answer,
                traceId: trace.traceId,
                offerToCache:
                  turn.turnIndex === 0 &&
                  container.semanticCache.enabled &&
                  !detectedLanguage?.romanized
                    ? () =>
                        container.semanticCache.offer({
                          question: latestText,
                          answer,
                          language,
                          messageId: responseMessage.id || messageId,
                          tools: finished.tools,
                        })
                    : undefined,
              },
              { safeguard: container.answerSafeguard, scores: container.scoreSink },
            ),
          );
        }
      },
      onError: (err: unknown) => {
        logger.error("chat stream error", {
          err: err instanceof Error ? err.message : String(err),
        });
        // Same JSON shape as the route's error responses, so the client
        // can tell this localized message apart from transport errors.
        return JSON.stringify({ code: "agent_unavailable", message: streamErrorText });
      },
    });
  } catch (err) {
    if (err instanceof OrchestratorUnavailableError) {
      logger.error("agent unavailable; returning offline message", {
        err: err.cause instanceof Error ? err.cause.message : String(err.cause),
      });
      const [response] = await Promise.all([
        offlineResponse(locale, messageId, "unavailable"),
        container.analytics.recordTurn({
          ...turn,
          messageId,
          language: null,
          promptVersion: null,
          traceId: trace.traceId,
          metrics: metrics.finish({ outcome: "offline_fallback", error: err.cause }),
        }),
      ]);
      finishTrace({ outcome: "offline_fallback" });
      return response;
    }
    logger.error("chat route: unexpected error", {
      err: err instanceof Error ? err.message : String(err),
    });
    await container.analytics.recordTurn({
      ...turn,
      messageId: null,
      language: null,
      promptVersion: null,
      traceId: trace.traceId,
      metrics: metrics.finish({ outcome: "error", error: err }),
    });
    finishTrace({ outcome: "error" });
    return NextResponse.json(
      { error: "An unexpected error occurred", code: "server_error" },
      { status: 500 },
    );
  }
}
