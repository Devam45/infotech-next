import { describe, it, expect, vi } from "vitest";
import { ProductService } from "./ProductService";
import type { IProductRepository } from "@/ports/IRepository";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore } from "@/ports/IVectorStore";
import type { Product, ProductInput } from "@/ports/types";

function makeProduct(over?: Partial<Product>): Product {
  return {
    id: "p1",
    category_id: "c1",
    name: "Test Laptop",
    brand: "TestBrand",
    model: "T-1",
    specs: { RAM: "16GB" },
    description: "Nice",
    price_min: 100,
    price_max: 200,
    quantity: 5,
    condition: "new",
    is_featured: false,
    is_active: true,
    embedding_text: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

function makeInput(): ProductInput {
  // Construct from a sample product, dropping the server-managed fields.
  const p = makeProduct();
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = p;
  return rest;
}

/**
 * Build a fake repo/embedding/vector trio. We only need a subset of each
 * port's methods, so we cast through Partial -> the full interface. This
 * keeps the test honest about which methods it depends on without faking
 * the whole API surface.
 */
function makeFakes(opts: {
  createReturn?: Product;
  updateReturn?: Product;
  embedReturn?: number[];
  embedThrows?: Error;
}) {
  const repo: Partial<IProductRepository> = {
    create: vi.fn(async () => opts.createReturn ?? makeProduct()),
    update: vi.fn(async () => opts.updateReturn ?? makeProduct()),
  };
  const embeddings: Partial<IEmbeddingProvider> = {
    embed: vi.fn(async () => {
      if (opts.embedThrows) throw opts.embedThrows;
      return opts.embedReturn ?? [0.1, 0.2];
    }),
  };
  const vectors: Partial<IVectorStore> = {
    upsert: vi.fn(async () => undefined),
  };
  return {
    repo,
    embeddings,
    vectors,
    svc: new ProductService(
      repo as IProductRepository,
      embeddings as IEmbeddingProvider,
      vectors as IVectorStore,
    ),
  };
}

describe("ProductService", () => {
  it("on create: calls repo.create, embeds, upserts vector, returns embedded=true", async () => {
    const { repo, embeddings, vectors, svc } = makeFakes({});
    const res = await svc.saveProduct(makeInput());

    expect(repo.create).toHaveBeenCalledOnce();
    expect(repo.update).not.toHaveBeenCalled();
    expect(embeddings.embed).toHaveBeenCalledOnce();
    expect(vectors.upsert).toHaveBeenCalledWith(
      "products",
      expect.objectContaining({ id: "p1", vector: [0.1, 0.2] }),
    );
    expect(res.embedded).toBe(true);
  });

  it("on update (id given): calls repo.update, not create", async () => {
    const { repo, svc } = makeFakes({
      updateReturn: makeProduct({ name: "Updated" }),
    });
    await svc.saveProduct(makeInput(), "p1");

    expect(repo.update).toHaveBeenCalledWith("p1", expect.any(Object));
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("on embed failure: product is still saved, embedded=false, reason logged", async () => {
    const { repo, vectors, svc } = makeFakes({
      embedThrows: new Error("Gemini quota exceeded"),
    });
    const res = await svc.saveProduct(makeInput());

    expect(repo.create).toHaveBeenCalledOnce();
    expect(vectors.upsert).not.toHaveBeenCalled();
    expect(res.embedded).toBe(false);
    expect(res.embedError).toContain("quota");
  });

  it("buildEmbeddingText (indirect): includes name, brand, model, description, specs", async () => {
    const { embeddings, svc } = makeFakes({});
    await svc.saveProduct(makeInput());

    // embeddings.embed is a vi.fn(); the typed access through Partial loses
    // the mock metadata, so we re-narrow via the vi mock helper.
    const embedMock = vi.mocked(embeddings.embed!);
    expect(embedMock).toHaveBeenCalledOnce();
    const textPassedToEmbed = embedMock.mock.calls[0]?.[0];
    expect(textPassedToEmbed).toBeDefined();
    expect(textPassedToEmbed).toContain("Test Laptop");
    expect(textPassedToEmbed).toContain("TestBrand");
    expect(textPassedToEmbed).toContain("T-1");
    expect(textPassedToEmbed).toContain("Nice");
    expect(textPassedToEmbed).toContain("RAM: 16GB");
  });
});
