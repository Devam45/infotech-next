/**
 * Supabase implementation of IFaqRepository.
 *
 * All queries hit the `faqs` table (INF-066 migration). RLS policies on
 * that table restrict anon reads to is_published=true and require an
 * authenticated session for any write operation, so admin server actions
 * must run in a logged-in server context.
 *
 * Follows the same pattern as SupabaseGalleryRepository and the other
 * leaf adapters in SupabaseMiscRepositories.ts: optional injected client
 * for testing, shared admin client by default, and centralized error
 * translation via translateSupabaseError.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IFaqRepository } from "@/ports/IRepository";
import type { FaqEntry, FaqEntryInput, FaqCategoryId } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

/** Single source of truth for the FAQs table name. */
const FAQS_TABLE = "faqs";

export class SupabaseFaqRepository implements IFaqRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): FaqEntry {
    return row as FaqEntry;
  }

  async findById(id: string): Promise<FaqEntry | null> {
    const { data, error } = await this.db.from(FAQS_TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find FAQ by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findAllPublished(): Promise<FaqEntry[]> {
    const { data, error } = await this.db
      .from(FAQS_TABLE)
      .select("*")
      .eq("is_published", true)
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true });
    if (error) translateSupabaseError(error, "find published FAQs");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findAll(): Promise<FaqEntry[]> {
    const { data, error } = await this.db
      .from(FAQS_TABLE)
      .select("*")
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true });
    if (error) translateSupabaseError(error, "find all FAQs");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async getMaxSortOrderInCategory(category: FaqCategoryId): Promise<number> {
    const { data, error } = await this.db
      .from(FAQS_TABLE)
      .select("sort_order")
      .eq("category", category)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find max sort_order in FAQ category");
    return data?.sort_order ?? 0;
  }

  async create(data: FaqEntryInput): Promise<FaqEntry> {
    const { data: row, error } = await this.db.from(FAQS_TABLE).insert(data).select("*").single();
    if (error) translateSupabaseError(error, "create FAQ");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<FaqEntryInput>): Promise<FaqEntry> {
    const { data: row, error } = await this.db
      .from(FAQS_TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update FAQ");
    if (!row) throw new NotFoundError("FaqEntry", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(FAQS_TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete FAQ");
  }
}
