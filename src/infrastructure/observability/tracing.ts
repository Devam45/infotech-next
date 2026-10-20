/**
 * Langfuse tracing over OpenTelemetry (ADR-011).
 *
 * - `registerTracing()` runs once per server instance from
 *   instrumentation.ts. Without LANGFUSE_* keys it does nothing, and every
 *   helper below becomes a no-op — the app behaves identically.
 * - Every AI SDK call is traced through the Langfuse AI SDK integration;
 *   personal data is masked before export (lib/pii-mask).
 * - Chat turns get a root span (`startTurnTrace`) so all model calls, tool
 *   calls and embeddings of one reply form one trace, grouped by
 *   conversation. Its trace id is stored on the chat_turns row.
 * - Background calls (translation, relevance, intent, judging) are sampled
 *   (LANGFUSE_BACKGROUND_SAMPLE_RATE) to stay inside the free plan's
 *   monthly units; chat turns are always kept.
 *
 * State lives on globalThis because instrumentation.ts and route handlers
 * are bundled separately and would otherwise see different module copies.
 */

import { context, trace } from "@opentelemetry/api";
import { waitUntil } from "@vercel/functions";
import { logger } from "@/lib/logger";
import { maskPII } from "@/lib/pii-mask";

interface TracingState {
  processor: { forceFlush(): Promise<void> } | null;
  /** Trace ids of chat turns started on this instance (always exported). */
  chatTraceIds: Set<string>;
}

const STATE_KEY = Symbol.for("infotech.tracing");
const MAX_TRACKED_TRACES = 5_000;

function state(): TracingState {
  const g = globalThis as unknown as Record<symbol, TracingState | undefined>;
  g[STATE_KEY] ??= { processor: null, chatTraceIds: new Set() };
  return g[STATE_KEY]!;
}

export function isTracingEnabled(): boolean {
  return state().processor !== null;
}

/** Called once by register-tracing.ts (Node.js runtime only). */
export function setSpanProcessor(processor: { forceFlush(): Promise<void> }): void {
  state().processor = processor;
}

/** Whether a trace id belongs to a chat turn started on this instance. */
export function isChatTrace(traceId: string): boolean {
  return state().chatTraceIds.has(traceId);
}

/** Deterministic 0–1 value from a trace id, so a whole trace is kept or dropped together. */
export function traceSampleValue(traceId: string): number {
  let hash = 0;
  for (let i = 0; i < traceId.length; i++) hash = (hash * 31 + traceId.charCodeAt(i)) >>> 0;
  return (hash % 10_000) / 10_000;
}

export function shouldExportTrace(
  traceId: string,
  isChatTrace: boolean,
  sampleRate: number,
): boolean {
  return isChatTrace || traceSampleValue(traceId) < sampleRate;
}

/** Attribute keys that hold identifiers (session, trace, user ids), never content. */
const ID_KEY = /(^|[._])id$/i;

interface MaskableSpan {
  attributes: Record<string, unknown>;
  events?: { attributes?: Record<string, unknown> }[];
}

function maskAttributes(attributes: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(attributes)) {
    if (!ID_KEY.test(key)) attributes[key] = maskPII(value);
  }
}

/** Mask personal data in every content attribute of a finished span, in place. */
export function maskSpanInPlace(span: MaskableSpan): void {
  maskAttributes(span.attributes);
  for (const event of span.events ?? []) if (event.attributes) maskAttributes(event.attributes);
}

/**
 * Runs before the Langfuse exporter. The AI SDK records prompts, messages
 * and tool arguments in its own attributes (ai.*, gen_ai.*), which
 * Langfuse's mask hook does not cover — so every attribute is masked here.
 */
export const piiMaskingSpanProcessor = {
  onStart: (): void => undefined,
  onEnd: (span: unknown): void => maskSpanInPlace(span as MaskableSpan),
  forceFlush: async (): Promise<void> => undefined,
  shutdown: async (): Promise<void> => undefined,
};

/** Export pending spans after the response is sent (serverless-safe). */
export function flushTracesLater(): void {
  const processor = state().processor;
  if (!processor) return;
  try {
    waitUntil(processor.forceFlush().catch(() => undefined));
  } catch {
    void processor.forceFlush().catch(() => undefined);
  }
}

export interface TurnTrace {
  /** Langfuse/OTel trace id, or null when tracing is off. */
  traceId: string | null;
  /** Run `fn` with this trace as the active context. */
  run<T>(fn: () => T): T;
  /** Close the root span with a short summary. */
  end(summary?: Record<string, unknown>): void;
}

const NOOP_TRACE: TurnTrace = { traceId: null, run: (fn) => fn(), end: () => undefined };

/**
 * Root span for one chat turn. Model calls, tools and embeddings made
 * inside `run()` become its children; the trace is grouped under the
 * conversation (Langfuse session).
 */
export async function startTurnTrace(params: {
  name: string;
  sessionId: string;
  tags: string[];
  metadata: Record<string, string>;
}): Promise<TurnTrace> {
  if (!isTracingEnabled()) return NOOP_TRACE;
  try {
    const { startObservation, propagateAttributes } = await import("@langfuse/tracing");
    const root = startObservation(params.name, { metadata: params.metadata }, { asType: "span" });
    const ids = state().chatTraceIds;
    if (ids.size > MAX_TRACKED_TRACES) ids.clear();
    ids.add(root.traceId);
    const ctx = trace.setSpan(context.active(), root.otelSpan);
    return {
      traceId: root.traceId,
      run: (fn) =>
        context.with(ctx, () =>
          propagateAttributes(
            {
              sessionId: params.sessionId,
              tags: params.tags,
              metadata: params.metadata,
              traceName: params.name,
            },
            fn,
          ),
        ),
      end: (summary) => {
        try {
          if (summary) root.update({ output: summary });
          root.end();
        } catch {
          // Tracing must never affect the reply.
        }
      },
    };
  } catch (err) {
    logger.warn("could not start turn trace", {
      err: err instanceof Error ? err.message : String(err),
    });
    return NOOP_TRACE;
  }
}
