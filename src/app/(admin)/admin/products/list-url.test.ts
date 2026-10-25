import { describe, expect, it } from "vitest";
import { editProductUrl, listQuery, productListUrl } from "./list-url";

describe("product list URLs", () => {
  it("keeps only the list filters", () => {
    expect(listQuery({ q: "dell", page: "3", saved: "1", embed_failed: undefined })).toBe(
      "q=dell&page=3",
    );
  });

  it("returns to the same filtered page after saving", () => {
    const back = listQuery({ q: "hp laptop", brand: "HP", page: "2" });
    expect(editProductUrl("p1", back)).toBe(
      "/admin/products/p1/edit?back=q%3Dhp%2Blaptop%26brand%3DHP%26page%3D2",
    );
    expect(productListUrl(back, { saved: "1" })).toBe(
      "/admin/products?q=hp+laptop&brand=HP&page=2&saved=1",
    );
  });

  it("never leaves the product list, whatever back says", () => {
    expect(productListUrl("https://evil.example/x?q=1", { saved: "1" })).toBe(
      "/admin/products?saved=1",
    );
    expect(productListUrl("//evil.example", { saved: "1" })).toBe("/admin/products?saved=1");
    expect(editProductUrl("p1", "")).toBe("/admin/products/p1/edit");
  });
});
