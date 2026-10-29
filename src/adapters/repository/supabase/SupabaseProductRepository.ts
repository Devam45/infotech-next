/**
 * Supabase implementation of IProductRepository.
 *
 * Talks to the `products` table via the service-role Supabase client.
 * Maps database rows to the domain Product type (validating with Zod on
 * the way out) and translates Supabase errors into DomainErrors.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { IProductRepository } from "@/ports/IRepository";
import type { Product, ProductInput, ProductFilter } from "@/ports/types";
import { NotFoundError } from "@/lib/errors";
import { getSupabaseAdminClient } from "./client";
import { translateSupabaseError } from "./errors";

const TABLE = "products";
/**
 * Every column except the 768-dim `embedding`: it is ~95% of a row's bytes
 * and only the database's vector search reads it.
 */
const COLUMNS =
  "id, category_id, name, brand, model, specs, description, price_min, price_max, quantity, condition, is_featured, is_active, embedding_text, created_at, updated_at";

/**
 * Escape Postgres LIKE wildcards (% and _) in user-supplied search input so
 * a query for "50%" doesn't become a wildcard match. Defensive even in
 * admin-only contexts.
 */
function escapeLike(s: string): string {
  return s.replace(/[%_]/g, "\\$&");
}

export class SupabaseProductRepository implements IProductRepository {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    // Allow injecting a client (for tests); default to the shared admin client.
    this.db = client ?? getSupabaseAdminClient();
  }

  /**
   * Map a raw DB row to the domain Product shape.
   *
   * Adapters map shapes; they do not enforce domain business rules.
   * Schema validation belongs in the service layer (core), which sits
   * between the API and this repository. Here we surface the row typed
   * as the port's Product.
   */
  private toDomain(row: unknown): Product {
    return row as Product;
  }

  async findById(id: string): Promise<Product | null> {
    const { data, error } = await this.db.from(TABLE).select(COLUMNS).eq("id", id).maybeSingle();

    if (error) translateSupabaseError(error, "find product by id");
    if (!data) return null;
    return this.toDomain(data);
  }

  async find(filter: ProductFilter): Promise<Product[]> {
    let query = this.db.from(TABLE).select(COLUMNS);

    // Apply filters only when provided
    if (filter.category_id !== undefined) {
      query = query.eq("category_id", filter.category_id);
    }
    if (filter.brand !== undefined) {
      query = query.eq("brand", filter.brand);
    }
    if (filter.condition !== undefined) {
      query = query.eq("condition", filter.condition);
    }
    if (filter.is_active !== undefined) {
      query = query.eq("is_active", filter.is_active);
    }
    if (filter.is_featured !== undefined) {
      query = query.eq("is_featured", filter.is_featured);
    }
    if (filter.in_stock === true) {
      query = query.gt("quantity", 0);
    }
    if (filter.price_min !== undefined) {
      query = query.gte("price_min", filter.price_min);
    }
    if (filter.price_max !== undefined) {
      query = query.lte("price_max", filter.price_max);
    }
    // INF-048: case-insensitive substring search across name/brand/model
    if (filter.search && filter.search.trim().length > 0) {
      const term = escapeLike(filter.search.trim());
      query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%`);
    }

    // Default ordering: newest first
    query = query.order("created_at", { ascending: false });

    // Pagination
    const limit = filter.limit ?? 50;
    const offset = filter.offset ?? 0;
    query = query.range(offset, offset + limit - 1);

    const { data, error } = await query;
    if (error) translateSupabaseError(error, "find products");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  /**
   * INF-048: count products matching the same filter shape as find().
   * Uses { count: 'exact', head: true } so Postgres returns only COUNT(*)
   * with zero rows transferred — cheap pagination companion to find().
   *
   * limit/offset are intentionally ignored here: pagination needs the
   * total across all pages, not the size of the current page.
   */
  async count(filter: ProductFilter): Promise<number> {
    let query = this.db.from(TABLE).select("*", { count: "exact", head: true });

    if (filter.category_id !== undefined) {
      query = query.eq("category_id", filter.category_id);
    }
    if (filter.brand !== undefined) {
      query = query.eq("brand", filter.brand);
    }
    if (filter.condition !== undefined) {
      query = query.eq("condition", filter.condition);
    }
    if (filter.is_active !== undefined) {
      query = query.eq("is_active", filter.is_active);
    }
    if (filter.is_featured !== undefined) {
      query = query.eq("is_featured", filter.is_featured);
    }
    if (filter.in_stock === true) {
      query = query.gt("quantity", 0);
    }
    if (filter.price_min !== undefined) {
      query = query.gte("price_min", filter.price_min);
    }
    if (filter.price_max !== undefined) {
      query = query.lte("price_max", filter.price_max);
    }
    if (filter.search && filter.search.trim().length > 0) {
      const term = escapeLike(filter.search.trim());
      query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%`);
    }

    const { count, error } = await query;
    if (error) translateSupabaseError(error, "count products");
    return count ?? 0;
  }

  async findFeatured(limit = 6): Promise<Product[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .eq("is_featured", true)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) translateSupabaseError(error, "find featured products");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .in("id", ids)
      .eq("is_active", true);
    if (error) translateSupabaseError(error, "find products by ids");
    const byId = new Map((data ?? []).map((row) => [row.id as string, this.toDomain(row)]));
    // Preserve the caller's order (e.g. semantic relevance ranking).
    return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
  }

  async findSimilar(productId: string, limit: number): Promise<Product[]> {
    const { data, error } = await this.db.rpc("similar_products", {
      p_id: productId,
      match_count: limit,
    });
    if (error) translateSupabaseError(error, "find similar products");
    return this.findByIds(((data ?? []) as Array<{ id: string }>).map((r) => r.id));
  }

  async findByCategory(categoryId: string, limit = 50): Promise<Product[]> {
    const { data, error } = await this.db
      .from(TABLE)
      .select(COLUMNS)
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) translateSupabaseError(error, "find products by category");
    return (data ?? []).map((row) => this.toDomain(row));
  }

  async findDistinctBrands(): Promise<string[]> {
    const { data, error } = await this.db
      .from("products")
      .select("brand")
      .eq("is_active", true)
      .not("brand", "is", null)
      .order("brand", { ascending: true });

    if (error) translateSupabaseError(error, "find distinct brands");

    // Dedupe (Supabase doesn't support DISTINCT directly on .select; we filter in JS)
    const seen = new Set<string>();
    const result: string[] = [];
    for (const row of data ?? []) {
      const brand = (row as { brand: string | null }).brand;
      if (brand && !seen.has(brand)) {
        seen.add(brand);
        result.push(brand);
      }
    }
    return result;
  }

  async create(data: ProductInput): Promise<Product> {
    const { data: row, error } = await this.db.from(TABLE).insert(data).select(COLUMNS).single();

    if (error) translateSupabaseError(error, "create product");
    return this.toDomain(row);
  }

  async update(id: string, patch: Partial<ProductInput>): Promise<Product> {
    const { data: row, error } = await this.db
      .from(TABLE)
      .update(patch)
      .eq("id", id)
      .select(COLUMNS)
      .maybeSingle();

    if (error) translateSupabaseError(error, "update product");
    if (!row) throw new NotFoundError("Product", id);
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.db.from(TABLE).delete().eq("id", id);
    if (error) translateSupabaseError(error, "delete product");
    // Idempotent: deleting a non-existent row is not an error.
  }

  async bulkToggleStock(ids: string[], inStock: boolean): Promise<number> {
    if (ids.length === 0) return 0;

    // We model "in stock" via quantity: set to 1 when enabling, 0 when disabling.
    // (A future refinement could preserve prior quantity; v1 keeps it simple.)
    const { data, error } = await this.db
      .from(TABLE)
      .update({ quantity: inStock ? 1 : 0 })
      .in("id", ids)
      .select("id");

    if (error) translateSupabaseError(error, "bulk toggle stock");
    return (data ?? []).length;
  }
}
