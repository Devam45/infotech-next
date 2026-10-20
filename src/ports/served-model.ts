/**
 * Contract between the model-fallback adapter and core metrics.
 *
 * The fallback middleware tags every model call's provider metadata with
 * the model that actually produced it and which attempt in the chain that
 * was. Core reads it from AI SDK step results to record, per turn, which
 * model answered and how many failovers happened — without importing the
 * adapter or keeping any request-scoped global state.
 */

export const SERVED_MODEL_METADATA_KEY = "modelFallback";

export interface ServedModelMetadata {
  /** "provider:modelId" of the model that produced the output. */
  servedBy: string;
  /** 1 = primary answered; 2 = first fallback; … */
  attempt: number;
}

/** Read the tag from a step's provider metadata (undefined if untagged). */
export function readServedModel(providerMetadata: unknown): ServedModelMetadata | undefined {
  if (!providerMetadata || typeof providerMetadata !== "object") return undefined;
  const tag = (providerMetadata as Record<string, unknown>)[SERVED_MODEL_METADATA_KEY];
  if (!tag || typeof tag !== "object") return undefined;
  const { servedBy, attempt } = tag as Partial<ServedModelMetadata>;
  if (typeof servedBy !== "string" || typeof attempt !== "number") return undefined;
  return { servedBy, attempt };
}
