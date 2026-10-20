/**
 * Model chain configuration: "provider:model" specs from env.
 *
 *   AGENT_PRIMARY_MODEL=google:gemini-3.5-flash-lite
 *   AGENT_FALLBACK_MODELS=google:gemini-3.1-flash-lite,mistral:mistral-small-latest,groq:openai/gpt-oss-120b
 *
 * Every model on a free tier has its own quota, so a longer chain of
 * different models multiplies free capacity. Backward compatible: a bare
 * primary id means Google, a bare fallback id means Groq (the previous
 * convention). Specs whose provider has no API key are skipped, so adding
 * Mistral to the chain is harmless until MISTRAL_API_KEY is set.
 */

export const MODEL_PROVIDERS = ["google", "groq", "mistral"] as const;
export type ModelProvider = (typeof MODEL_PROVIDERS)[number];

export interface ModelSpec {
  provider: ModelProvider;
  modelId: string;
}

export function parseModelSpec(raw: string, defaultProvider: ModelProvider): ModelSpec {
  const spec = raw.trim();
  const colon = spec.indexOf(":");
  if (colon > 0) {
    const prefix = spec.slice(0, colon);
    if ((MODEL_PROVIDERS as readonly string[]).includes(prefix)) {
      const modelId = spec.slice(colon + 1).trim();
      if (!modelId) throw new Error(`Model spec "${raw}" has no model id`);
      return { provider: prefix as ModelProvider, modelId };
    }
  }
  if (!spec) throw new Error("Empty model spec");
  return { provider: defaultProvider, modelId: spec };
}

export function parseModelList(raw: string, defaultProvider: ModelProvider): ModelSpec[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => parseModelSpec(s, defaultProvider));
}

/** Keep specs whose provider is configured; drop duplicates, keep order. */
export function usableSpecs(
  specs: ModelSpec[],
  hasKey: (provider: ModelProvider) => boolean,
): ModelSpec[] {
  const seen = new Set<string>();
  return specs.filter((s) => {
    const key = `${s.provider}:${s.modelId}`;
    if (!hasKey(s.provider) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
