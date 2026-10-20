/**
 * Supabase adapter for the semantic answer cache (migration 0006).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CacheCandidate,
  CacheEntryInput,
  ISemanticCacheRepository,
} from "@/ports/ISemanticCache";
import type { SupportedLanguage } from "@/ports/ILanguageDetector";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

export class SupabaseSemanticCacheRepository implements ISemanticCacheRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async match(
    embedding: number[],
    language: SupportedLanguage,
    minSimilarity: number,
    limit: number,
  ): Promise<CacheCandidate[]> {
    const { data, error } = await this.db.rpc("match_semantic_cache", {
      query_embedding: embedding,
      match_language: language,
      match_threshold: minSimilarity,
      match_count: limit,
    });
    if (error) translateSupabaseError(error, "match semantic cache");
    return ((data ?? []) as Array<Record<string, unknown>>).map((r) => ({
      id: r.id as string,
      question: r.question as string,
      answer: r.answer as string,
      similarity: r.similarity as number,
    }));
  }

  async insert(entry: CacheEntryInput): Promise<void> {
    const { error } = await this.db.from("semantic_cache").insert(entry);
    if (error) translateSupabaseError(error, "store semantic cache entry");
  }

  async recordHit(id: string): Promise<void> {
    const { error } = await this.db.rpc("record_semantic_cache_hit", { p_id: id });
    if (error) translateSupabaseError(error, "record semantic cache hit");
  }

  async clear(): Promise<void> {
    const { error } = await this.db
      .from("semantic_cache")
      .delete()
      .gte("created_at", "1970-01-01T00:00:00Z");
    if (error) translateSupabaseError(error, "clear semantic cache");
  }

  async deleteExpired(): Promise<number> {
    const { count, error } = await this.db
      .from("semantic_cache")
      .delete({ count: "exact" })
      .lt("expires_at", new Date().toISOString());
    if (error) translateSupabaseError(error, "delete expired cache entries");
    return count ?? 0;
  }
}
