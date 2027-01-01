/**
 * Model failover as a Vercel AI SDK middleware.
 *
 * Problem this solves:
 *   streamText() returns immediately; provider failures (Gemini free-tier
 *   429s, 5xx, network drops) surface LATER, inside the stream. A
 *   try/catch around streamText therefore never sees them, and the
 *   customer gets a generic error instead of an answer from the backup.
 *
 * How it works:
 *   The wrapper sits at the model layer, below streamText. For every
 *   model call (including each step of a multi-step tool loop) it:
 *     1. Calls the primary model's doStream / doGenerate.
 *     2. For streams, waits for the first meaningful part. If the call
 *        throws, or the stream opens with an error part, nothing has
 *        reached the customer yet, so it is safe to transparently retry
 *        on the next model in the chain.
 *     3. Once content starts flowing it commits to that model.
 *
 *   Any pre-content failure triggers failover except a caller abort —
 *   a backup model can only help, and if it fails too the last error
 *   is surfaced unchanged.
 *
 *   Slow counts as failed: a model that has produced no content within
 *   `attemptTimeoutMs` (free tiers can queue requests for 30s+) is
 *   abandoned and the next model is tried. The last model in the chain is
 *   never timed out — a slow answer beats no answer.
 *
 *   Circuit breaker: a model that was rate-limited, overloaded or too
 *   slow is skipped for a while (the provider's Retry-After, else
 *   `cooldownMs`), so every request and every tool step doesn't wait on
 *   a model that is known to be down. The last model is never skipped.
 *
 *   Every result is tagged (provider metadata, see ports/served-model)
 *   with the model that produced it and its attempt number, so per-turn
 *   metrics can record which model answered and how often we failed over.
 */

import { APICallError, wrapLanguageModel, type LanguageModel } from "ai";
import { SERVED_MODEL_METADATA_KEY, type ServedModelMetadata } from "@/ports/served-model";

/** The concrete (object) model shape — excludes plain model-id strings. */
export type ChatModel = Extract<LanguageModel, { specificationVersion: "v4" }>;

type StreamResult = Awaited<ReturnType<ChatModel["doStream"]>>;
type StreamPart = StreamResult["stream"] extends ReadableStream<infer P> ? P : never;
type CallOptions = Parameters<ChatModel["doStream"]>[0];
type GenerateResult = Awaited<ReturnType<ChatModel["doGenerate"]>>;
type ProviderMetadata = NonNullable<GenerateResult["providerMetadata"]>;

export interface FallbackEvent {
  from: string;
  to: string;
  error: unknown;
  /** True when the provider flagged the error as retryable (429 / 5xx / timeouts). */
  retryable: boolean;
}

export interface ModelFallbackOptions {
  /** Called every time the wrapper moves from one model to the next. */
  onFallback?: (event: FallbackEvent) => void;
  /**
   * Abandon a (non-final) model that has not produced its first content
   * within this many milliseconds. 0 or undefined disables the timeout.
   */
  attemptTimeoutMs?: number;
  /**
   * How long to skip a (non-final) model after a retryable failure or a
   * timeout when the provider sends no Retry-After. Default 60 s; 0 disables.
   */
  cooldownMs?: number;
  /**
   * On a 429 whose Retry-After is at most this long, wait and retry the
   * same model instead of failing over (up to MAX_RATE_LIMIT_WAITS per
   * call). 0 (default) fails over at once — right for live customers; the
   * quality gate sets it so it measures the main model, not a fallback.
   */
  rateLimitWaitMs?: number;
  /** Clock, for tests. */
  now?: () => number;
  /** Delay, for tests. */
  sleep?: (ms: number) => Promise<void>;
}

const DEFAULT_COOLDOWN_MS = 60_000;
const MAX_RATE_LIMIT_WAITS = 3;
/** Cap for provider Retry-After values (daily quotas can say "try again in 20m"). */
const MAX_COOLDOWN_MS = 30 * 60_000;

/** A model was too slow to start answering and was skipped. */
export class ModelAttemptTimeoutError extends Error {
  constructor(model: string, ms: number) {
    super(`${model} produced no content within ${ms} ms`);
    this.name = "ModelAttemptTimeoutError";
  }
}

interface Attempt {
  signal: AbortSignal;
  /** Rejects with ModelAttemptTimeoutError when the budget runs out. */
  timedOut: Promise<never>;
  didTimeOut: () => boolean;
  clear: () => void;
}

/**
 * A per-attempt abort signal: follows the caller's signal, and also fires
 * when the attempt's time budget runs out (without aborting the caller).
 */
function startAttempt(parent: AbortSignal | undefined, model: string, timeoutMs: number): Attempt {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  const follow = () => controller.abort(parent?.reason);
  if (parent?.aborted) controller.abort(parent.reason);
  else parent?.addEventListener("abort", follow, { once: true });

  const timedOut = new Promise<never>((_, reject) => {
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        expired = true;
        const error = new ModelAttemptTimeoutError(model, timeoutMs);
        controller.abort(error);
        reject(error);
      }, timeoutMs);
    }
  });
  timedOut.catch(() => undefined);

  return {
    signal: controller.signal,
    timedOut,
    didTimeOut: () => expired,
    clear: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", follow);
    },
  };
}

/**
 * Stream parts that carry no customer-visible content. Thinking is one: Groq
 * refuses a malformed tool call only after it, and that left an empty reply.
 */
const PREAMBLE_PARTS = new Set<StreamPart["type"]>([
  "stream-start",
  "response-metadata",
  "reasoning-start",
  "reasoning-delta",
  "reasoning-end",
]);

function describe(model: ChatModel): string {
  return `${model.provider}:${model.modelId}`;
}

function isAbort(err: unknown, options: CallOptions): boolean {
  if (options.abortSignal?.aborted) return true;
  return err instanceof Error && err.name === "AbortError";
}

function isRetryable(err: unknown): boolean {
  if (APICallError.isInstance(err)) return err.isRetryable;
  // Network-level failures (DNS, reset, fetch TypeError) carry no status.
  return err instanceof TypeError;
}

/** Retry-After header as milliseconds (seconds or an HTTP date), if present. */
function retryAfterMs(err: APICallError, now: number): number | null {
  const header = Object.entries(err.responseHeaders ?? {}).find(
    ([key]) => key.toLowerCase() === "retry-after",
  )?.[1];
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(date - now, 0);
}

/**
 * How long to skip a model after this failure; 0 = don't skip. Only
 * capacity problems count (rate limits, overload, timeouts, network) —
 * a bad request says nothing about the model's availability.
 */
function cooldownFor(err: unknown, defaultMs: number, now: number): number {
  if (defaultMs <= 0) return 0;
  if (err instanceof ModelAttemptTimeoutError || err instanceof TypeError) return defaultMs;
  if (!APICallError.isInstance(err) || !err.isRetryable) return 0;
  return Math.min(retryAfterMs(err, now) ?? defaultMs, MAX_COOLDOWN_MS);
}

/**
 * Read parts until the first content-bearing one. Returns either the
 * error found before any content, or a replacement stream that replays
 * the buffered parts and then continues with the rest of the original.
 */
async function peekStream(
  result: StreamResult,
): Promise<{ error: unknown } | { result: StreamResult }> {
  const reader = result.stream.getReader();
  const buffered: StreamPart[] = [];

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.type === "error") {
      reader.releaseLock();
      await result.stream.cancel().catch(() => undefined);
      return { error: value.error };
    }
    buffered.push(value);
    if (!PREAMBLE_PARTS.has(value.type)) break;
  }

  const replay = new ReadableStream<StreamPart>({
    start(controller) {
      for (const part of buffered) controller.enqueue(part);
    },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });

  return { result: { ...result, stream: replay } };
}

function withServedModel(
  metadata: ProviderMetadata | undefined,
  model: ChatModel,
  attempt: number,
): ProviderMetadata {
  const tag: ServedModelMetadata = { servedBy: describe(model), attempt };
  return { ...metadata, [SERVED_MODEL_METADATA_KEY]: { ...tag } };
}

/** Tag the stream's finish part with the model that produced it. */
function tagStream(result: StreamResult, model: ChatModel, attempt: number): StreamResult {
  const tagged = result.stream.pipeThrough(
    new TransformStream<StreamPart, StreamPart>({
      transform(part, controller) {
        controller.enqueue(
          part.type === "finish"
            ? { ...part, providerMetadata: withServedModel(part.providerMetadata, model, attempt) }
            : part,
        );
      },
    }),
  );
  return { ...result, stream: tagged };
}

/**
 * Wrap `primary` so that pre-content failures fall through to each of
 * `fallbacks` in order. With no fallbacks the primary is returned as-is.
 */
export function withModelFallback(
  primary: ChatModel,
  fallbacks: ChatModel[],
  options: ModelFallbackOptions = {},
): ChatModel {
  if (fallbacks.length === 0) return primary;
  const chain = [primary, ...fallbacks];

  const timeoutMs = options.attemptTimeoutMs ?? 0;
  const cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  const now = options.now ?? Date.now;
  // shortcut: circuit state lives in this server instance's memory; other
  // instances learn on their own first failure. Move to a shared store
  // (e.g. Upstash) if that first slow failover matters at scale.
  const skipUntil = new Map<number, number>();
  const isOpen = (i: number) => (skipUntil.get(i) ?? 0) > now();
  const trip = (i: number, error: unknown) => {
    const ms = cooldownFor(error, cooldownMs, now());
    if (ms > 0) skipUntil.set(i, now() + ms);
  };
  const rateLimitWaitMs = options.rateLimitWaitMs ?? 0;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  /** Milliseconds to wait before retrying the same model, or null to fail over. */
  const waitBeforeRetry = (error: unknown, waitsSoFar: number): number | null => {
    if (rateLimitWaitMs <= 0 || waitsSoFar >= MAX_RATE_LIMIT_WAITS) return null;
    if (!APICallError.isInstance(error) || error.statusCode !== 429) return null;
    const ms = retryAfterMs(error, now());
    return ms !== null && ms <= rateLimitWaitMs ? ms : null;
  };
  const notify = (from: ChatModel, to: ChatModel, error: unknown) =>
    options.onFallback?.({
      from: describe(from),
      to: describe(to),
      error,
      retryable: isRetryable(error),
    });

  return wrapLanguageModel({
    model: primary,
    middleware: {
      async wrapGenerate({ params }) {
        let lastError: unknown;
        let waits = 0;
        for (let i = 0; i < chain.length; i++) {
          const isLast = i === chain.length - 1;
          if (!isLast && isOpen(i)) continue;
          const attempt = startAttempt(
            params.abortSignal,
            describe(chain[i]),
            isLast ? 0 : timeoutMs,
          );
          try {
            const pending = Promise.resolve(
              chain[i].doGenerate({ ...params, abortSignal: attempt.signal }),
            );
            pending.catch(() => undefined);
            const result = await Promise.race([pending, attempt.timedOut]);
            skipUntil.delete(i);
            return {
              ...result,
              providerMetadata: withServedModel(result.providerMetadata, chain[i], i + 1),
            };
          } catch (err) {
            if (!attempt.didTimeOut() && isAbort(err, params)) throw err;
            const wait = waitBeforeRetry(err, waits);
            if (wait !== null) {
              waits++;
              await sleep(wait);
              i--; // retry the same model
              continue;
            }
            if (!attempt.didTimeOut() && isLast) throw err;
            lastError = err;
            trip(i, err);
            notify(chain[i], chain[i + 1]!, err);
          } finally {
            attempt.clear();
          }
        }
        throw lastError;
      },

      async wrapStream({ params }) {
        let lastError: unknown;
        let waits = 0;
        for (let i = 0; i < chain.length; i++) {
          const isLast = i === chain.length - 1;
          if (isLast) {
            // The final model always gets to finish (with the caller's signal).
            for (;;) {
              try {
                return tagStream(await chain[i].doStream(params), chain[i], i + 1);
              } catch (err) {
                const wait = waitBeforeRetry(err, waits);
                if (wait === null) throw err;
                waits++;
                await sleep(wait);
              }
            }
          }
          if (isOpen(i)) continue;
          const attempt = startAttempt(params.abortSignal, describe(chain[i]), timeoutMs);
          try {
            const opening = Promise.resolve(
              chain[i].doStream({ ...params, abortSignal: attempt.signal }),
            );
            opening.catch(() => undefined);
            const raw = await Promise.race([opening, attempt.timedOut]);
            const peeking = peekStream(raw);
            peeking.catch(() => undefined);
            const peeked = await Promise.race([peeking, attempt.timedOut]);
            // Content is flowing: from here on only the caller can abort.
            attempt.clear();
            if ("result" in peeked) {
              skipUntil.delete(i);
              return tagStream(peeked.result, chain[i], i + 1);
            }
            lastError = peeked.error;
          } catch (err) {
            attempt.clear();
            if (!attempt.didTimeOut() && isAbort(err, params)) throw err;
            lastError = err;
          }
          const wait = waitBeforeRetry(lastError, waits);
          if (wait !== null) {
            waits++;
            await sleep(wait);
            i--; // retry the same model
            continue;
          }
          trip(i, lastError);
          notify(chain[i], chain[i + 1]!, lastError);
        }
        throw lastError;
      },
    },
  }) as ChatModel;
}
