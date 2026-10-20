/**
 * Ports for the semantic answer cache (migration 0006).
 *
 * A repeat question ("do you do EMI?") can be answered from an earlier
 * answer instead of a full agent run — saving free-tier model quota.
 * Similarity finds candidates; an AI check decides whether an answer is
 * reusable at all and whether a cached answer really answers the new
 * question. Nothing here is keyword-based.
 */

import type { SupportedLanguage } from "./ILanguageDetector";

export interface CacheCandidate {
  id: string;
  question: string;
  answer: string;
  similarity: number;
}

export interface CacheEntryInput {
  language: SupportedLanguage;
  question: string;
  answer: string;
  embedding: number[];
  source_message_id: string | null;
  expires_at: string;
}

export interface ISemanticCacheRepository {
  match(
    embedding: number[],
    language: SupportedLanguage,
    minSimilarity: number,
    limit: number,
  ): Promise<CacheCandidate[]>;
  insert(entry: CacheEntryInput): Promise<void>;
  recordHit(id: string): Promise<void>;
  /** Drop everything (shop facts or FAQs changed). */
  clear(): Promise<void>;
  deleteExpired(): Promise<number>;
}

export interface ICacheJudge {
  /** Is this answer valid for anyone, at any time (no time, stock or personal dependence)? */
  isReusable(question: string, answer: string): Promise<boolean>;
  /** Does the cached answer fully and correctly answer the new question? */
  fits(question: string, cached: { question: string; answer: string }): Promise<boolean>;
}
