/**
 * Call options for small classification-style LLM calls (language
 * detection, search relevance).
 *
 * - Minimal Gemini "thinking": a label or an id list needs no deliberation.
 *   Gemini 3.x takes thinkingLevel (thinkingBudget is rejected as invalid).
 * - No SDK retry-with-backoff: these calls run on a model-fallback chain,
 *   so a rate-limited provider should hand over to the next model at once
 *   instead of stalling the page or the chat for seconds.
 *
 * Provider options are namespaced, so the Google setting is ignored by
 * Groq models in the same chain.
 */
export const FAST_CLASSIFICATION = {
  maxRetries: 0,
  providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" } } },
} as const;

export interface FastClassificationParams {
  maxRetries: number;
  providerOptions: Record<string, Record<string, unknown>>;
  /** Trace name for this kind of call (Langfuse / OpenTelemetry). */
  telemetry?: { functionId: string };
}
