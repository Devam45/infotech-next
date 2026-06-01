import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { SupabaseProductImageRepository } from "./SupabaseProductImageRepository";
import { SupabaseProductRepository } from "./SupabaseProductRepository";
import type { Product } from "@/ports/types";

const images = new SupabaseProductImageRepository();
const products = new SupabaseProductRepository();

let testProduct: Product;
const createdImageIds: string[] = [];

beforeAll(async () => {
  testProduct = await products.create({
    category_id: null,
    name: `IMGTEST Product ${Date.now()}`,
    brand: null,
    model: null,
    specs: {},
    description: null,
    price_min: 0,
    price_max: 0,
    quantity: 0,
    condition: "new",
    is_featured: false,
    is_active: true,
    embedding_text: null,
  });
});

afterAll(async () => {
  for (const id of createdImageIds) await images.delete(id);
  if (testProduct) await products.delete(testProduct.id);
});

describe("SupabaseProductImageRepository (integration)", () => {
  it("create + findByProductId round-trips with ordering", async () => {
    const a = await images.create({
      product_id: testProduct.id,
      storage_path: `imgtest/${testProduct.id}/a.png`,
      alt_text: "A",
      is_primary: true,
      sort_order: 1,
    });
    const b = await images.create({
      product_id: testProduct.id,
      storage_path: `imgtest/${testProduct.id}/b.png`,
      alt_text: "B",
      is_primary: false,
      sort_order: 2,
    });
    createdImageIds.push(a.id, b.id);

    const rows = await images.findByProductId(testProduct.id);
    expect(rows.length).toBe(2);
    expect(rows[0].sort_order).toBeLessThanOrEqual(rows[1].sort_order);
  });

  it("delete is idempotent", async () => {
    const img = await images.create({
      product_id: testProduct.id,
      storage_path: `imgtest/${testProduct.id}/del.png`,
      alt_text: null,
      is_primary: false,
      sort_order: 99,
    });
    await images.delete(img.id);
    await expect(images.delete(img.id)).resolves.toBeUndefined();
    expect(await images.findById(img.id)).toBeNull();
  });
});
