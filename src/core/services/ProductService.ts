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
import type { IVectorStore, VectorMatch } from "@/ports/IVectorStore";
import type { IRelevanceJudge, RelevanceCandidate } from "@/ports/IRelevanceJudge";
import type { Product, ProductInput } from "@/ports/types";
import { logger } from "@/lib/logger";

export interface SaveProductResult {
  product: Product;
  /** True if embed + upsert both succeeded; false on best-effort failure. */
  embedded: boolean;
  /** Human-friendly reason if embedded === false. */
  embedError?: string;
}

export interface SemanticSearchOptions {
  categorySlug?: string;
  brand?: string;
  /** Maximum matches to consider (default 48). */
  limit?: number;
  /** Minimum cosine similarity (default 0.4, same as the agent's tool). */
  threshold?: number;
}

export class ProductService {
  constructor(
    private readonly products: IProductRepository,
    private readonly embeddings: IEmbeddingProvider,
    private readonly vectors: IVectorStore,
    private readonly relevance?: IRelevanceJudge,
  ) {}

  /**
   * Meaning-based catalog search: "light laptop for college" finds thin
   * 14-inch notebooks even when those words appear nowhere in the listing.
   * Results are ordered by relevance.
   */
  async semanticSearch(query: string, opts: SemanticSearchOptions = {}): Promise<Product[]> {
    const embedding = await this.embeddings.embed(query);
    const filter: Record<string, unknown> = {};
    if (opts.categorySlug) filter.category_slug = opts.categorySlug;
    if (opts.brand) filter.brand = opts.brand;
    const matches = await this.vectors.search("products", embedding, {
      limit: opts.limit ?? 48,
      threshold: opts.threshold ?? 0.4,
      filter,
    });
    const ids = await this.keepRelevant(query, matches);
    return this.products.findByIds(ids);
  }

  /**
   * Similarity alone cannot say "nothing fits" (a small catalog scores
   * every laptop close to a CCTV query), so the judge drops candidates of
   * the wrong kind. Order stays by similarity; without a judge, or when it
   * is unavailable, all matches are kept.
   */
  private async keepRelevant(query: string, matches: VectorMatch[]): Promise<string[]> {
    const ids = matches.map((m) => m.id);
    if (!this.relevance || matches.length === 0) return ids;
    const candidates: RelevanceCandidate[] = matches.map((m) => ({
      id: m.id,
      text: describeMatch(m),
    }));
    const relevant = await this.relevance.selectRelevant(query, candidates);
    if (relevant === null) return ids;
    const keep = new Set(relevant);
    return ids.filter((id) => keep.has(id));
  }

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
    const embedError = await this.embedProduct(product);
    return embedError === null
      ? { product, embedded: true }
      : { product, embedded: false, embedError };
  }

  /**
   * (Re)compute one product's search embedding.
   * @returns null on success, or the failure reason (never throws).
   */
  async embedProduct(product: Product): Promise<string | null> {
    const text = this.buildEmbeddingText(product);
    try {
      const vector = await this.embeddings.embed(text);
      await this.vectors.upsert("products", { id: product.id, vector, content: text });
      return null;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      logger.warn("[ProductService] embedding failed; product saved without vector", {
        productId: product.id,
        reason,
      });
      return reason;
    }
  }

  /**
   * Re-embed every product (active and hidden). Used by
   * `pnpm reindex:products` after bulk imports or an embedding-model change.
   */
  async reindexAll(): Promise<{ total: number; failed: Array<{ id: string; reason: string }> }> {
    const products = await this.products.find({});
    const failed: Array<{ id: string; reason: string }> = [];
    for (const product of products) {
      const reason = await this.embedProduct(product);
      if (reason !== null) failed.push({ id: product.id, reason });
    }
    return { total: products.length, failed };
  }
}

/** Compact text for the relevance judge, from the vector row's metadata. */
function describeMatch(m: VectorMatch): string {
  const meta = m.metadata ?? {};
  const specs =
    meta.specs && typeof meta.specs === "object"
      ? Object.entries(meta.specs as Record<string, unknown>)
          .map(([k, v]) => `${k}: ${String(v)}`)
          .join(", ")
      : "";
  return [
    m.content,
    meta.brand,
    meta.category_name && `category: ${String(meta.category_name)}`,
    meta.condition && `condition: ${String(meta.condition)}`,
    specs,
    meta.price_min != null && `price from ${String(meta.price_min)}`,
  ]
    .filter((s) => typeof s === "string" && s.trim().length > 0)
    .join("; ");
}
