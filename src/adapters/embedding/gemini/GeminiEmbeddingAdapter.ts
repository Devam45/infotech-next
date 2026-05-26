/**
 * Gemini implementation of IEmbeddingProvider (gemini-embedding-001, 768-dim).
 *
 * Converts text into semantic vectors used by the vector store for similarity
 * search. The dimensionality (768) must match the pgvector column definitions
 * and the SupabaseVectorAdapter's VECTOR_DIM.
 *
 * embed()      -> one text   -> one vector (e.g., a user query)
 * embedBatch() -> many texts -> many vectors (e.g., bulk product/knowledge ingest)
 *
 * Most providers cap batch size; we chunk internally so callers can pass any
 * number of texts.
 */

import { GoogleGenAI } from "@google/genai";
import type { IEmbeddingProvider, EmbeddingVector } from "@/ports/IEmbeddingProvider";
import { ValidationError, ExternalServiceError } from "@/lib/errors";

const DEFAULT_MODEL = "gemini-embedding-001";
const DIMENSIONS = 768;

/** Provider batch cap — chunk larger requests into calls of this size. */
const MAX_BATCH = 100;

/**
 * L2-normalize a vector. gemini-embedding-001 does NOT normalize outputs when
 * outputDimensionality < 3072, so we normalize to keep cosine similarity correct.
 */
function normalize(vector: number[]): number[] {
  let sumSq = 0;

  for (const v of vector) {
    sumSq += v * v;
  }

  const mag = Math.sqrt(sumSq);

  return mag === 0 ? vector : vector.map((v) => v / mag);
}

export class GeminiEmbeddingAdapter implements IEmbeddingProvider {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string = DEFAULT_MODEL) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  getDimensions(): number {
    return DIMENSIONS;
  }

  async embed(text: string): Promise<EmbeddingVector> {
    if (text.trim().length === 0) {
      throw new ValidationError("Cannot embed empty text");
    }

    const [vector] = await this.callEmbed([text]);

    return vector;
  }

  async embedBatch(texts: string[]): Promise<EmbeddingVector[]> {
    if (texts.length === 0) {
      return [];
    }

    if (texts.some((t) => t.trim().length === 0)) {
      throw new ValidationError("Cannot embed empty text in batch");
    }

    // Chunk into provider-sized batches, preserving input order.
    const results: EmbeddingVector[] = [];

    for (let i = 0; i < texts.length; i += MAX_BATCH) {
      const chunk = texts.slice(i, i + MAX_BATCH);
      const vectors = await this.callEmbed(chunk);

      results.push(...vectors);
    }

    return results;
  }

  /** Single API call to embed a chunk of texts; maps the response to vectors. */
  private async callEmbed(texts: string[]): Promise<EmbeddingVector[]> {
    let response;

    try {
      response = await this.client.models.embedContent({
        model: this.model,
        contents: texts,
        config: {
          outputDimensionality: DIMENSIONS,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);

      const retryable = /rate|quota|429|503|unavailable|timeout/i.test(message);

      throw new ExternalServiceError("gemini-embedding", `embed failed: ${message}`, {
        retryable,
        cause: err,
      });
    }

    const embeddings = response.embeddings ?? [];

    if (embeddings.length !== texts.length) {
      throw new ExternalServiceError(
        "gemini-embedding",
        `expected ${texts.length} embeddings, got ${embeddings.length}`,
        { retryable: false },
      );
    }

    return embeddings.map((e) => {
      const values = (e as { values?: number[] }).values ?? [];

      if (values.length !== DIMENSIONS) {
        throw new ExternalServiceError(
          "gemini-embedding",
          `expected ${DIMENSIONS}-dim embedding, got ${values.length}`,
          { retryable: false },
        );
      }

      return normalize(values);
    });
  }
}
