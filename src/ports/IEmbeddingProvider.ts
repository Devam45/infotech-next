/**
 * Port for converting text into vector embeddings.
 *
 * An "embedding" is a high-dimensional vector (array of floats) that
 * captures the semantic meaning of text. Texts with similar meanings
 * produce vectors that are mathematically close (high cosine similarity).
 *
 * This is the foundation of semantic search: a customer asks for
 * "a laptop for college", and we find products whose embeddings are
 * close to the query embedding — regardless of exact keywords.
 *
 * Implementations:
 * - GeminiEmbeddingAdapter (default, 768 dimensions, "text-embedding-004")
 * - (future) OpenAIEmbeddingAdapter (1536 dimensions, "text-embedding-3-small")
 *
 * IMPORTANT: Vectors from different providers/models are NOT interchangeable.
 * Switching providers requires re-embedding all existing data.
 *
 * Used by:
 * - KnowledgeService when ingesting docs into the knowledge base
 * - InventoryService when saving products (embedding their descriptions)
 * - AgentOrchestrator when embedding user queries before vector search
 */
export interface IEmbeddingProvider {
  /**
   * Embed a single piece of text.
   * Use this for one-off operations like embedding a user query.
   *
   * @param text - The text to embed (typically 1-500 tokens)
   * @returns The embedding vector
   * @throws ExternalServiceError if the provider fails or rate-limits
   * @throws ValidationError if text is empty or exceeds max length
   */
  embed(text: string): Promise<EmbeddingVector>;

  /**
   * Embed multiple texts in a single API call.
   * Much faster and cheaper than calling embed() in a loop.
   * Used when ingesting the knowledge base or bulk-embedding products.
   *
   * Most providers cap batch size around 100 — adapters should handle
   * chunking internally if the caller provides more.
   *
   * @param texts - Array of texts to embed
   * @returns Array of vectors, in the same order as input texts
   * @throws ExternalServiceError if the provider fails
   * @throws ValidationError if any text is empty
   */
  embedBatch(texts: string[]): Promise<EmbeddingVector[]>;

  /**
   * The dimensionality of vectors produced by this provider.
   * Useful for sanity-checking that DB schema matches provider output.
   *
   * Example: Gemini text-embedding-004 returns 768.
   * Example: OpenAI text-embedding-3-small returns 1536.
   *
   * @returns The number of dimensions in each vector
   */
  getDimensions(): number;
}

/**
 * A vector embedding — an array of floats representing semantic meaning.
 *
 * The length of this array equals the provider's dimensionality
 * (e.g., 768 for Gemini text-embedding-004).
 *
 * These vectors are stored in the database as Postgres `vector(N)` columns
 * via the pgvector extension, and compared using cosine distance.
 */
export type EmbeddingVector = number[];
