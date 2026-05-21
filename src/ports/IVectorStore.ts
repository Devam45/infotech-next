/**
 * Port for storing and querying vector embeddings.
 *
 * A vector store is a specialized database optimized for similarity
 * search: given a query vector, return the K rows whose stored vectors
 * are closest in vector space (typically by cosine similarity).
 *
 * Implementations:
 * - SupabaseVectorAdapter (default, pgvector extension, HNSW index)
 * - (future) QdrantVectorAdapter, PineconeVectorAdapter
 *
 * Backed by tables with a `vector(N)` column and an HNSW index for
 * fast approximate nearest neighbor (ANN) search. N must match the
 * embedding provider's dimensionality (see IEmbeddingProvider.getDimensions).
 *
 * Used by:
 * - InventoryService for semantic product search
 * - KnowledgeService for RAG retrieval
 */
export interface IVectorStore {
  /**
   * Insert or update a vector record.
   * If a record with the same ID exists, it's updated; otherwise inserted.
   *
   * @param collection - Logical group ("products" or "knowledge_chunks")
   * @param record - The record to upsert
   * @throws ExternalServiceError if the database is unavailable
   * @throws ValidationError if vector dimensions don't match the collection schema
   */
  upsert(collection: VectorCollection, record: VectorRecord): Promise<void>;

  /**
   * Insert or update multiple records in a single transaction.
   * Used when bulk-ingesting (e.g., knowledge base re-ingestion).
   *
   * @param collection - Logical group
   * @param records - Array of records to upsert
   */
  upsertBatch(collection: VectorCollection, records: VectorRecord[]): Promise<void>;

  /**
   * Find the most similar records to a query vector.
   *
   * @param collection - Which collection to search in
   * @param query - The query vector (must match collection's dimensionality)
   * @param options - Optional limit, threshold, and metadata filters
   * @returns Array of matches sorted by similarity (highest first), empty if no matches
   * @throws ExternalServiceError if the database is unavailable
   */
  search(
    collection: VectorCollection,
    query: EmbeddingVector,
    options?: VectorSearchOptions,
  ): Promise<VectorMatch[]>;

  /**
   * Delete a record by ID.
   * Idempotent — does not throw if the record does not exist.
   *
   * @param collection - Which collection contains the record
   * @param id - The record's unique ID
   */
  delete(collection: VectorCollection, id: string): Promise<void>;
}

/**
 * Named collection of vectors.
 * Each collection has its own table, dimensionality, and indexing strategy.
 *
 * Adding a new collection requires a DB migration; this type is exhaustive
 * by design so the compiler catches typos and unsupported collections.
 */
export type VectorCollection = "products" | "knowledge_chunks";

/**
 * A record to insert or update in the vector store.
 */
export interface VectorRecord {
  /** Unique identifier within the collection (typically the entity's primary key) */
  id: string;
  /** The embedding vector */
  vector: EmbeddingVector;
  /** The original text that was embedded (for display in results) */
  content: string;
  /** Optional metadata for filtering and result display (e.g., category, price_range) */
  metadata?: Record<string, unknown>;
}

/**
 * Options to refine a similarity search.
 */
export interface VectorSearchOptions {
  /** Maximum number of matches to return (default: 10) */
  limit?: number;
  /** Minimum similarity score (0-1) — matches below this are filtered out (default: 0) */
  threshold?: number;
  /**
   * Metadata filters: only return records whose metadata matches all keys.
   * Example: { category: "laptops", in_stock: true }
   * Implementations may translate this to SQL WHERE clauses.
   */
  filter?: Record<string, unknown>;
}

/**
 * A single match from a similarity search.
 */
export interface VectorMatch {
  /** ID of the matched record */
  id: string;
  /** The original text content of the matched record */
  content: string;
  /**
   * Similarity score (0-1, higher is more similar).
   * Calculated as cosine similarity. 1.0 = identical, 0.0 = unrelated.
   */
  score: number;
  /** Metadata that was stored with the record */
  metadata: Record<string, unknown>;
}

/**
 * Re-export from IEmbeddingProvider for convenience.
 */
import type { EmbeddingVector } from "./IEmbeddingProvider";
export type { EmbeddingVector };
