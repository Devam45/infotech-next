/**
 * LLM-backed relevance judge for catalog search.
 *
 * Reads the shopper's request (any language) and the vector-search
 * candidates, and returns the ones that actually satisfy it. Unknown ids
 * in the model's answer are dropped; on any failure it returns null so
 * search falls back to plain similarity ranking.
 *
 * Verdicts are memoized briefly per (query, candidate set), so reloading
 * or paging a search does not spend another model call. A catalog change
 * alters the candidate set and therefore the key.
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import type { IRelevanceJudge, RelevanceCandidate } from "@/ports/IRelevanceJudge";
import { FAST_CLASSIFICATION, type FastClassificationParams } from "@/adapters/llm/call-options";
import { logger } from "@/lib/logger";

const SYSTEM = `You filter search results for a computer shop's product catalog.
Given a shopper's request (it may be in English, Hindi, Marathi or a mix) and candidate products, return the ids of the candidates that satisfy the request.
- Keep a product if a reasonable shopper would want to see it for this request, including close alternatives (e.g. a slightly different spec or budget).
- Drop products of a different kind than what was asked for (e.g. laptops when the request is for a printer, router or camera).
- If nothing fits, return an empty list.
- Only return ids that appear in the candidates.`;

const schema = z.object({ relevantIds: z.array(z.string()) });

export type GenerateRelevanceFn = (
  params: {
    model: LanguageModel;
    schema: typeof schema;
    system: string;
    prompt: string;
    temperature: number;
    abortSignal?: AbortSignal;
  } & FastClassificationParams,
) => Promise<{ object: z.infer<typeof schema> }>;

const defaultGenerate = generateObject as unknown as GenerateRelevanceFn;

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;

export class LlmRelevanceJudge implements IRelevanceJudge {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateRelevanceFn = defaultGenerate,
    private readonly timeoutMs = 6000,
    private readonly now: () => number = Date.now,
  ) {}

  private readonly cache = new Map<string, { ids: string[]; expiresAt: number }>();

  async selectRelevant(query: string, candidates: RelevanceCandidate[]): Promise<string[] | null> {
    if (candidates.length === 0) return [];
    const known = new Set(candidates.map((c) => c.id));
    const key = `${query.trim().toLowerCase()}|${[...known].sort().join(",")}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > this.now()) return cached.ids;
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system: SYSTEM,
        prompt: `Shopper's request: ${JSON.stringify(query)}\n\nCandidates (JSON):\n${JSON.stringify(candidates)}`,
        temperature: 0,
        ...FAST_CLASSIFICATION,
        telemetry: { functionId: "search.relevance" },
        abortSignal: AbortSignal.timeout(this.timeoutMs),
      });
      const ids = object.relevantIds.filter((id) => known.has(id));
      this.remember(key, ids);
      return ids;
    } catch (err) {
      logger.warn("relevance judge unavailable; using similarity ranking", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  private remember(key: string, ids: string[]): void {
    if (this.cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, { ids, expiresAt: this.now() + CACHE_TTL_MS });
  }
}
