/**
 * Supabase implementations of the remaining "leaf" repositories:
 * Categories, Reviews, and Gallery items.
 *
 * These share the standard adapter pattern (shared client + error translation,
 * rows cast to the port type). Grouped in one file because each is small and
 * they have no cross-dependencies.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ICategoryRepository,
  IReviewRepository,
  IGalleryRepository,
} from "@/ports/IRepository";
import type { Category, Review, ReviewInput, GalleryItem, GalleryItemInput } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

// ---------------------------------------------------------------------------
// Categories — seeded by migration; repository is read-only + base methods.
// ---------------------------------------------------------------------------

export class SupabaseCategoryRepository implements ICategoryRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): Category {
    return row as Category;
  }

  async findById(id: string): Promise<Category | null> {
    const { data, error } = await this.db.from("categories").select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find category by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findAllActive(): Promise<Category[]> {
    const { data, error } = await this.db
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) translateSupabaseError(error, "find active categories");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const { data, error } = await this.db
      .from("categories")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find category by slug");
    if (!data) return null;
    return this.toDomain(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from("categories").delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete category");
  }
}

// ---------------------------------------------------------------------------
// Reviews — customer reviews with owner moderation (approve / feature).
// ---------------------------------------------------------------------------

/** Single source of truth for the reviews table name. */
const REVIEWS_TABLE = "reviews";

export class SupabaseReviewRepository implements IReviewRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): Review {
    return row as Review;
  }

  async findById(id: string): Promise<Review | null> {
    const { data, error } = await this.db
      .from(REVIEWS_TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find review by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findFeatured(limit = 6): Promise<Review[]> {
    const { data, error } = await this.db
      .from(REVIEWS_TABLE)
      .select("*")
      .eq("is_approved", true)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) translateSupabaseError(error, "find featured reviews");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findAllApproved(): Promise<Review[]> {
    const { data, error } = await this.db
      .from(REVIEWS_TABLE)
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });
    if (error) translateSupabaseError(error, "find approved reviews");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findAll(): Promise<Review[]> {
    const { data, error } = await this.db
      .from(REVIEWS_TABLE)
      .select("*")
      .order("created_at", { ascending: false });
    if (error) translateSupabaseError(error, "find all reviews");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findPending(): Promise<Review[]> {
    const { data, error } = await this.db
      .from(REVIEWS_TABLE)
      .select("*")
      .eq("is_approved", false)
      .order("created_at", { ascending: true });
    if (error) translateSupabaseError(error, "find pending reviews");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async create(data: ReviewInput): Promise<Review> {
    const { data: row, error } = await this.db
      .from(REVIEWS_TABLE)
      .insert(data)
      .select("*")
      .single();
    if (error) translateSupabaseError(error, "create review");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<ReviewInput>): Promise<Review> {
    const { data: row, error } = await this.db
      .from(REVIEWS_TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update review");
    if (!row) throw new NotFoundError("Review", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(REVIEWS_TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete review");
  }
}

// ---------------------------------------------------------------------------
// Gallery — before/after repair showcase entries.
// ---------------------------------------------------------------------------

/** Single source of truth for the gallery table name. */
const GALLERY_TABLE = "repair_gallery";

export class SupabaseGalleryRepository implements IGalleryRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): GalleryItem {
    return row as GalleryItem;
  }

  async findById(id: string): Promise<GalleryItem | null> {
    const { data, error } = await this.db
      .from(GALLERY_TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) translateSupabaseError(error, "find gallery item by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findAllPublished(): Promise<GalleryItem[]> {
    const { data, error } = await this.db
      .from(GALLERY_TABLE)
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });
    if (error) translateSupabaseError(error, "find published gallery items");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findAll(): Promise<GalleryItem[]> {
    const { data, error } = await this.db
      .from(GALLERY_TABLE)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) translateSupabaseError(error, "find all gallery items");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async create(data: GalleryItemInput): Promise<GalleryItem> {
    const { data: row, error } = await this.db
      .from(GALLERY_TABLE)
      .insert(data)
      .select("*")
      .single();
    if (error) translateSupabaseError(error, "create gallery item");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<GalleryItemInput>): Promise<GalleryItem> {
    const { data: row, error } = await this.db
      .from(GALLERY_TABLE)
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) translateSupabaseError(error, "update gallery item");
    if (!row) throw new NotFoundError("GalleryItem", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(GALLERY_TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete gallery item");
  }
}
