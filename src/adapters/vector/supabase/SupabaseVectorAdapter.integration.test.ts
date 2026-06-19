/**
 * Integration tests for SupabaseVectorAdapter.
 * Hits the REAL Supabase database — requires .env.local.
 *
 * Uses synthetic 768-dim vectors (no real embedding model needed yet) to
 * prove both search RPCs are callable and upsert/search/delete round-trips.
 */

import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { SupabaseVectorAdapter } from "./SupabaseVectorAdapter";
import { SupabaseProductRepository } from "@/adapters/repository/supabase/SupabaseProductRepository";
import { SupabaseCategoryRepository } from "@/adapters/repository/supabase/SupabaseMiscRepositories";
import {
  SupabaseKnowledgeDocRepository,
  SupabaseKnowledgeChunkRepository,
} from "@/adapters/repository/supabase/SupabaseKnowledgeRepository";
import type { EmbeddingVector } from "@/ports/IVectorStore";

const vectors = new SupabaseVectorAdapter();
const products = new SupabaseProductRepository();
const categories = new SupabaseCategoryRepository();
const docs = new SupabaseKnowledgeDocRepository();
const chunks = new SupabaseKnowledgeChunkRepository();

const createdProductIds: string[] = [];
const createdDocIds: string[] = [];

/** A unit vector pointing along one axis — deterministic and 768-dim. */
function axisVector(axis: number): EmbeddingVector {
  const v = new Array(768).fill(0);
  v[axis] = 1;
  return v;
}

afterAll(async () => {
  for (const id of createdProductIds) await products.delete(id);
  for (const id of createdDocIds) await docs.delete(id); // cascades to chunks
});

describe("SupabaseVectorAdapter — products (integration)", () => {
  let productId: string;

  beforeAll(async () => {
    // search_products INNER JOINs categories, so the product needs a real
    // category_id to appear in results. Use the first seeded category.
    const cats = await categories.findAllActive();
    const categoryId = cats[0].id;

    const p = await products.create({
      category_id: categoryId,
      name: "VECTORTEST Gaming Laptop",
      brand: "TestBrand",
      model: "VT-1",
      specs: {},
      description: "test",
      price_min: 50000,
      price_max: 60000,
      quantity: 5,
      condition: "new",
      is_featured: false,
      is_active: true,
      embedding_text: null,
    });
    productId = p.id;
    createdProductIds.push(p.id);
  });

  it("upsert() sets an embedding on an existing product", async () => {
    await expect(
      vectors.upsert("products", {
        id: productId,
        vector: axisVector(0),
        content: "VECTORTEST Gaming Laptop",
      }),
    ).resolves.toBeUndefined();
  });

  it("search('products') is callable and finds the upserted product", async () => {
    const matches = await vectors.search("products", axisVector(0), {
      limit: 10,
      threshold: 0,
      filter: { in_stock_only: true },
    });
    // RPC callable + our product (same vector => similarity ~1) should appear
    expect(Array.isArray(matches)).toBe(true);
    const hit = matches.find((m) => m.id === productId);
    expect(hit).toBeDefined();
    expect(hit!.score).toBeGreaterThan(0.9);
  });

  it("delete() clears the embedding (idempotent)", async () => {
    await expect(vectors.delete("products", productId)).resolves.toBeUndefined();
    await expect(vectors.delete("products", productId)).resolves.toBeUndefined();
  });

  it("rejects a wrong-dimension vector", async () => {
    await expect(
      vectors.upsert("products", { id: productId, vector: [1, 2, 3], content: "x" }),
    ).rejects.toThrow();
  });
});

describe("SupabaseVectorAdapter — knowledge (integration)", () => {
  let chunkId: string;

  beforeAll(async () => {
    const doc = await docs.create({
      title: "VECTORTEST Doc",
      category: "policy",
      language: "en",
      source_path: `vectortest/${Date.now()}.md`,
      content_hash: null,
    });
    createdDocIds.push(doc.id);
    const [chunk] = await chunks.createBatch([
      { doc_id: doc.id, chunk_index: 0, content: "Return policy is 7 days.", token_count: 6 },
    ]);
    chunkId = chunk.id;
  });

  it("upsert() sets an embedding on an existing chunk", async () => {
    await expect(
      vectors.upsert("knowledge_chunks", {
        id: chunkId,
        vector: axisVector(1),
        content: "Return policy is 7 days.",
      }),
    ).resolves.toBeUndefined();
  });

  it("search('knowledge_chunks') is callable and finds the chunk", async () => {
    const matches = await vectors.search("knowledge_chunks", axisVector(1), {
      limit: 10,
      threshold: 0,
      filter: { language: "en" },
    });
    expect(Array.isArray(matches)).toBe(true);
    const hit = matches.find((m) => m.id === chunkId);
    expect(hit).toBeDefined();
    expect(hit!.content).toContain("Return policy");
  });
});
