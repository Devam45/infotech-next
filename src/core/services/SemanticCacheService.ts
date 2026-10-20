/**
 * SemanticCacheService — answer repeat questions without a full agent run.
 *
 * Scope (deliberately narrow, so a cached answer is never wrong):
 *   - only the FIRST message of a chat is looked up (no earlier context
 *     that the answer could depend on);
 *   - only answers that used no tools, or only the knowledge base, are
 *     offered — anything involving live stock, prices from the catalog,
 *     leads or tickets is never cached;
 *   - an AI check must agree the answer is valid for anyone at any time
 *     (not "we're open now", not personal), and another AI check must
 *     agree a cached answer fully answers the new question;
 *   - entries expire (TTL) and the whole cache is cleared when shop
 *     settings or FAQs change.
 *
 * Never throws: on any failure the caller just runs the agent.
 */

import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { ICacheJudge, ISemanticCacheRepository } from "@/ports/ISemanticCache";
import type { SupportedLanguage } from "@/ports/ILanguageDetector";
import { logger } from "@/lib/logger";

/** Tools whose results are safe to reuse (the owner-written knowledge base). */
const CACHEABLE_TOOLS = new Set(["query_knowledge"]);
const MAX_QUESTION_CHARS = 1000;
const MAX_ANSWER_CHARS = 8000;
const MIN_ANSWER_CHARS = 20;
const CANDIDATES = 3;

export interface SemanticCacheConfig {
  enabled: boolean;
  ttlHours: number;
  minSimilarity: number;
}

export interface CacheHit {
  id: string;
  answer: string;
  similarity: number;
}

export class SemanticCacheService {
  constructor(
    private readonly repo: ISemanticCacheRepository,
    private readonly judge: ICacheJudge,
    private readonly embeddings: IEmbeddingProvider,
    private readonly config: SemanticCacheConfig,
    private readonly now: () => Date = () => new Date(),
  ) {}

  get enabled(): boolean {
    return this.config.enabled;
  }

  /** A reusable earlier answer for this question, or null. */
  async lookup(question: string, language: SupportedLanguage): Promise<CacheHit | null> {
    const q = question.trim();
    if (!this.config.enabled || !q || q.length > MAX_QUESTION_CHARS) return null;
    try {
      const embedding = await this.embeddings.embed(q);
      const candidates = await this.repo.match(
        embedding,
        language,
        this.config.minSimilarity,
        CANDIDATES,
      );
      for (const c of candidates) {
        if (await this.judge.fits(q, { question: c.question, answer: c.answer })) {
          await this.repo.recordHit(c.id).catch(() => undefined);
          return { id: c.id, answer: c.answer, similarity: c.similarity };
        }
      }
      return null;
    } catch (err) {
      logger.warn("semantic cache lookup failed; running the agent", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  /**
   * Offer a finished first-turn answer to the cache.
   * @returns true when it was stored.
   */
  async offer(params: {
    question: string;
    answer: string;
    language: SupportedLanguage;
    messageId: string | null;
    tools: string[];
  }): Promise<boolean> {
    const question = params.question.trim();
    const answer = params.answer.trim();
    if (
      !this.config.enabled ||
      !question ||
      question.length > MAX_QUESTION_CHARS ||
      answer.length < MIN_ANSWER_CHARS ||
      answer.length > MAX_ANSWER_CHARS ||
      params.tools.some((t) => !CACHEABLE_TOOLS.has(t))
    ) {
      return false;
    }
    try {
      if (!(await this.judge.isReusable(question, answer))) return false;
      const embedding = await this.embeddings.embed(question);
      const expires = new Date(this.now().getTime() + this.config.ttlHours * 3_600_000);
      await this.repo.insert({
        language: params.language,
        question,
        answer,
        embedding,
        source_message_id: params.messageId,
        expires_at: expires.toISOString(),
      });
      return true;
    } catch (err) {
      logger.warn("could not store answer in semantic cache", {
        err: err instanceof Error ? err.message : String(err),
      });
      return false;
    }
  }

  /** Invalidate everything (shop facts or FAQs changed). Never throws. */
  async clear(): Promise<void> {
    try {
      await this.repo.clear();
    } catch (err) {
      logger.warn("could not clear semantic cache", {
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async deleteExpired(): Promise<number> {
    return this.repo.deleteExpired();
  }
}
