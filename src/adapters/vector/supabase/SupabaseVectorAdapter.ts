/**
 * Supabase + pgvector implementation of IVectorStore.
 *
 * Semantic similarity search over two collections:
 * - "products"          -> products.embedding,        via RPC search_products
 * - "knowledge_chunks"  -> knowledge_chunks.embedding, via RPC search_knowledge
 *
 * Both tables already exist (created by their repositories / migration); this
 * adapter only manages the `embedding` vector column and runs ANN search via
 * the HNSW-indexed RPCs. Vectors are 768-dim (Gemini text-embedding-004).
 *
 * upsert/upsertBatch UPDATE the embedding of an existing row (the row itself
 * is created by the relevant repository). Search dispatches to the matching
 * Postgres RPC and maps results to the VectorMatch port type.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  IVectorStore,
  VectorCollection,
  VectorRecord,
  VectorSearchOptions,
  VectorMatch,
  EmbeddingVector,
} from "@/ports/IVectorStore";
import { ValidationError } from "@/lib/errors";
import { getSupabaseAdminClient } from "@/adapters/repository/supabase/client";
import { translateSupabaseError } from "@/adapters/repository/supabase/errors";

/** Embedding dimensionality — must match the embedding provider and DB columns. */
const VECTOR_DIM = 768;

/** Map each collection to its physical table. */
const TABLE: Record<VectorCollection, string> = {
  products: "products",
  knowledge_chunks: "knowledge_chunks",
};

/** pgvector wants a vector literal like "[0.1,0.2,...]" when updating a column. */
function toVectorLiteral(vector: EmbeddingVector): string {
  return `[${vector.join(",")}]`;
}

export class SupabaseVectorAdapter implements IVectorStore {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  private assertDim(vector: EmbeddingVector): void {
    if (vector.length !== VECTOR_DIM) {
      throw new ValidationError(
        `Embedding must have ${VECTOR_DIM} dimensions, got ${vector.length}`,
      );
    }
  }

  async upsert(collection: VectorCollection, record: VectorRecord): Promise<void> {
    this.assertDim(record.vector);
    // Update the embedding (and the stored text, for debugging) on the existing row.
    const patch: Record<string, unknown> = {
      embedding: toVectorLiteral(record.vector),
    };
    if (collection === "products") {
      patch.embedding_text = record.content;
    }
    const { error } = await this.db.from(TABLE[collection]).update(patch).eq("id", record.id);
    if (error) translateSupabaseError(error, `upsert vector into ${collection}`);
  }

  async upsertBatch(collection: VectorCollection, records: VectorRecord[]): Promise<void> {
    // pgvector has no native multi-row UPDATE via PostgREST; do them in
    // sequence. Each is a single-row update; callers batch at the ingestion level.
    for (const record of records) {
      await this.upsert(collection, record);
    }
  }

  async search(
    collection: VectorCollection,
    query: EmbeddingVector,
    options?: VectorSearchOptions,
  ): Promise<VectorMatch[]> {
    this.assertDim(query);
    const limit = options?.limit ?? 10;
    const threshold = options?.threshold ?? 0;
    const filter = options?.filter ?? {};

    if (collection === "products") {
      const { data, error } = await this.db.rpc("search_products", {
        query_embedding: query,
        match_threshold: threshold,
        match_count: limit,
        filter_category_slug: (filter.category_slug as string) ?? null,
        filter_brand: (filter.brand as string) ?? null,
        filter_min_price: (filter.min_price as number) ?? null,
        filter_max_price: (filter.max_price as number) ?? null,
        filter_in_stock_only: (filter.in_stock_only as boolean) ?? false,
      });
      if (error) translateSupabaseError(error, "search products");
      return (data ?? []).map(
        (row: Record<string, unknown>): VectorMatch => ({
          id: row.id as string,
          content: (row.name as string) ?? "",
          score: row.similarity as number,
          metadata: {
            brand: row.brand,
            model: row.model,
            category_name: row.category_name,
            category_slug: row.category_slug,
            specs: row.specs,
            description: row.description,
            price_min: row.price_min,
            price_max: row.price_max,
            quantity: row.quantity,
            condition: row.condition,
          },
        }),
      );
    }

    // knowledge_chunks
    const { data, error } = await this.db.rpc("search_knowledge", {
      query_embedding: query,
      match_threshold: threshold,
      match_count: limit,
      filter_language: (filter.language as string) ?? "en",
      filter_category: (filter.category as string) ?? null,
    });
    if (error) translateSupabaseError(error, "search knowledge");
    return (data ?? []).map(
      (row: Record<string, unknown>): VectorMatch => ({
        id: row.chunk_id as string,
        content: (row.content as string) ?? "",
        score: row.similarity as number,
        metadata: {
          doc_id: row.doc_id,
          doc_title: row.doc_title,
          doc_category: row.doc_category,
        },
      }),
    );
  }

  async delete(collection: VectorCollection, id: string): Promise<void> {
    // "Deleting a vector" means clearing the embedding column; the row itself
    // is owned by its repository. Idempotent.
    const { error } = await this.db
      .from(TABLE[collection])
      .update({ embedding: null })
      .eq("id", id);
    if (error) translateSupabaseError(error, `delete vector from ${collection}`);
  }
}
