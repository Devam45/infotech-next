/**
 * Supabase implementation of IProductImageRepository.
 *
 * Stores rows in the product_images table. Image bytes live in the
 * product-images storage bucket; this table holds metadata (path,
 * alt, ordering) and the product foreign key.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IProductImageRepository } from "@/ports/IRepository";
import type { ProductImage, ProductImageInput } from "@/ports/types";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "product_images";

export class SupabaseProductImageRepository implements IProductImageRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private toDomain(row: unknown): ProductImage {
    return row as ProductImage;
  }

  async findById(id: string): Promise<ProductImage | null> {
    const { data, error } = await this.db.from(TABLE).select("*").eq("id", id).maybeSingle();
    if (error) translateSupabaseError(error, "find product image by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async findByProductId(productId: string): Promise<ProductImage[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) translateSupabaseError(error, "find images by product id");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findByProductIds(productIds: string[]): Promise<ProductImage[]> {
    if (productIds.length === 0) return [];
    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) translateSupabaseError(error, "find images by product ids");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async create(data: ProductImageInput): Promise<ProductImage> {
    const { data: row, error } = await this.db.from(TABLE).insert(data).select("*").single();
    if (error) translateSupabaseError(error, "create product image");
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete product image");
  }
}
