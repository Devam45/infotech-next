/**
 * Port for judging which search candidates genuinely match a shopper's
 * request.
 *
 * Vector similarity ranks well but cannot say "none of these fit": with a
 * small catalog, a query for a CCTV camera still scores every laptop in
 * the same narrow band as real matches. A judge reads the request and the
 * candidates and keeps only the ones that satisfy it.
 *
 * Implementations:
 *  - LlmRelevanceJudge (default) — structured-output LLM call.
 *
 * Contract: returns the ids of relevant candidates (a subset of the input
 * ids), or null when the judge is unavailable — callers then keep their
 * own ranking. NEVER throws.
 */

export interface RelevanceCandidate {
  id: string;
  /** Plain-text description of the candidate (name, brand, specs...). */
  text: string;
}

export interface IRelevanceJudge {
  selectRelevant(query: string, candidates: RelevanceCandidate[]): Promise<string[] | null>;
}
