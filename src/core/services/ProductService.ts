/**
 * ProductService — orchestrates product persistence + auto-embedding.
 *
 * Why a service, not direct repo calls from the route:
 * Save involves three ports working together (repository, embedding, vector
 * store). That's the textbook home for a service: the place where multi-port
 * orchestration lives, the route stays thin, and the unit tests can run
 * against fakes for all three.
 *
 * Failure model (best-effort embed):
 * If embedding/upsert fails AFTER the product is saved, we log the failure
 * and surface a warning but DO NOT roll back the save. Reasoning: the product
 * being in the catalog is the stronger guarantee; semantic search degrades
 * gracefully (the product just won't surface in vector results until the
 * embed succeeds on a re-save or a future re-index sweep).
 */

import type { IProductRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore } from "@/ports/IVectorStore";
import type { Product, ProductInput } from "@/ports/types";
import { logger } from "@/lib/logger";

export interface SaveProductResult {
  product: Product;
  /** True if embed + upsert both succeeded; false on best-effort failure. */
  embedded: boolean;
  /** Human-friendly reason if embedded === false. */
  embedError?: string;
}

export class ProductService {
  constructor(
    private readonly products: IProductRepository,
    private readonly embeddings: IEmbeddingProvider,
    private readonly vectors: IVectorStore,
  ) {}

  /**
   * Build the text we embed for semantic search. Includes everything a customer
   * might phrase a query about: brand/model/description/specs key-value pairs.
   */
  private buildEmbeddingText(p: Product): string {
    const specsLine = Object.entries(p.specs ?? {})
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(", ");
    return [p.name, p.brand, p.model, p.description, specsLine]
      .filter((s) => s && String(s).trim().length > 0)
      .join(". ");
  }

  /**
   * Create or update a product and (best-effort) refresh its vector embedding.
   *
   * @param input  Full ProductInput (validated upstream)
   * @param id     If provided, update; otherwise create
   */
  async saveProduct(input: ProductInput, id?: string): Promise<SaveProductResult> {
    // 1. Persist to the catalog (the strong guarantee).
    const product = id ? await this.products.update(id, input) : await this.products.create(input);

    // 2. Best-effort embed + upsert (the soft guarantee).
    const text = this.buildEmbeddingText(product);
    try {
      const vector = await this.embeddings.embed(text);
      await this.vectors.upsert("products", {
        id: product.id,
        vector,
        content: text,
      });
      return { product, embedded: true };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      logger.warn("[ProductService] embedding failed; product saved without vector", {
        productId: product.id,
        reason,
      });
      return { product, embedded: false, embedError: reason };
    }
  }
}
