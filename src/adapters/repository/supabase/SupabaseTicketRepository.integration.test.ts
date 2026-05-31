/**
 * Integration tests for SupabaseProductRepository.
 * Hits the REAL Supabase database — requires .env.local with service role key.
 *
 * Run with: pnpm test:integration
 * Each test cleans up the rows it creates.
 */

import { describe, it, expect, afterAll } from "vitest";
import { SupabaseProductRepository } from "./SupabaseProductRepository";
import type { ProductInput } from "@/ports/types";

const repo = new SupabaseProductRepository();
const createdIds: string[] = [];

function sampleProduct(overrides?: Partial<ProductInput>): ProductInput {
  return {
    category_id: null,
    name: `TEST Product ${Date.now()}`,
    brand: "TestBrand",
    model: "TM-100",
    specs: { RAM: "16GB", Storage: "512GB SSD" },
    description: "Integration test product",
    price_min: 50000,
    price_max: 60000,
    quantity: 5,
    condition: "new",
    is_featured: false,
    is_active: true,
    embedding_text: null,
    ...overrides,
  };
}

afterAll(async () => {
  // Clean up every product this test created
  for (const id of createdIds) {
    await repo.delete(id);
  }
});

describe("SupabaseProductRepository (integration)", () => {
  it("create() inserts and returns a product with an id", async () => {
    const created = await repo.create(sampleProduct());
    createdIds.push(created.id);
    expect(created.id).toBeTruthy();
    expect(created.name).toContain("TEST Product");
    expect(created.condition).toBe("new");
  });

  it("findById() returns the created product", async () => {
    const created = await repo.create(sampleProduct());
    createdIds.push(created.id);
    const found = await repo.findById(created.id);
    expect(found).not.toBeNull();
    expect(found?.id).toBe(created.id);
  });

  it("findById() returns null for a non-existent id", async () => {
    const found = await repo.findById("00000000-0000-0000-0000-000000000000");
    expect(found).toBeNull();
  });

  it("update() modifies fields and returns the updated product", async () => {
    const created = await repo.create(sampleProduct());
    createdIds.push(created.id);
    const updated = await repo.update(created.id, { name: "TEST Updated Name" });
    expect(updated.name).toBe("TEST Updated Name");
  });

  it("update() throws NotFoundError for a missing product", async () => {
    await expect(
      repo.update("00000000-0000-0000-0000-000000000000", { name: "x" }),
    ).rejects.toThrow();
  });

  it("find() with is_featured filter returns featured products", async () => {
    const created = await repo.create(sampleProduct({ is_featured: true }));
    createdIds.push(created.id);
    const results = await repo.find({ is_featured: true, limit: 100 });
    expect(results.some((p) => p.id === created.id)).toBe(true);
  });

  it("findFeatured() returns only featured + active products", async () => {
    const created = await repo.create(sampleProduct({ is_featured: true, is_active: true }));
    createdIds.push(created.id);
    const featured = await repo.findFeatured(50);
    expect(featured.some((p) => p.id === created.id)).toBe(true);
    expect(featured.every((p) => p.is_featured)).toBe(true);
  });

  it("bulkToggleStock() updates quantity for multiple products", async () => {
    const a = await repo.create(sampleProduct({ quantity: 10 }));
    const b = await repo.create(sampleProduct({ quantity: 10 }));
    createdIds.push(a.id, b.id);
    const count = await repo.bulkToggleStock([a.id, b.id], false);
    expect(count).toBe(2);
    const reloaded = await repo.findById(a.id);
    expect(reloaded?.quantity).toBe(0);
  });

  it("delete() removes a product (idempotent)", async () => {
    const created = await repo.create(sampleProduct());
    await repo.delete(created.id);
    const found = await repo.findById(created.id);
    expect(found).toBeNull();
    // Deleting again should not throw
    await expect(repo.delete(created.id)).resolves.toBeUndefined();
  });

  // INF-048: pagination companion — count must match find() length when no limit
  it("count() returns the same total as find() with the same filter", async () => {
    // Two products with a shared distinctive brand so the filter is precise.
    const brand = `TESTBR-${Date.now()}`;
    const a = await repo.create(sampleProduct({ brand }));
    const b = await repo.create(sampleProduct({ brand }));
    createdIds.push(a.id, b.id);

    const total = await repo.count({ brand });
    const rows = await repo.find({ brand, limit: 1000 });

    expect(total).toBe(rows.length);
    expect(total).toBe(2);
  });

  // INF-048: search filter — case-insensitive substring across name/brand/model
  it("find() with search matches name, brand, or model (case-insensitive)", async () => {
    const stamp = Date.now();
    const byName = await repo.create(sampleProduct({ name: `ZZZ-SearchByName ${stamp}` }));
    const byBrand = await repo.create(sampleProduct({ brand: `ZZZ-SearchByBrand-${stamp}` }));
    const byModel = await repo.create(sampleProduct({ model: `ZZZ-SearchByModel-${stamp}` }));
    createdIds.push(byName.id, byBrand.id, byModel.id);

    // Case-insensitive query that should hit all three via different columns.
    const matches = await repo.find({ search: "zzz-search", limit: 100 });
    const ids = matches.map((p) => p.id);
    expect(ids).toContain(byName.id);
    expect(ids).toContain(byBrand.id);
    expect(ids).toContain(byModel.id);
  });
});
