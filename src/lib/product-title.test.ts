import { describe, expect, it } from "vitest";
import { productTitle } from "./product-title";

describe("productTitle", () => {
  it("prefixes the brand when the name lacks it", () => {
    expect(productTitle("Dell", "Inspiron 15 3000")).toBe("Dell Inspiron 15 3000");
  });

  it("does not repeat a brand already in the name, ignoring case", () => {
    expect(productTitle("Acer", "Acer Nitro V 15")).toBe("Acer Nitro V 15");
    expect(productTitle("HP", "hp Pavilion 15")).toBe("hp Pavilion 15");
  });

  it("uses the name alone when there is no brand", () => {
    expect(productTitle(null, "Custom Gaming PC")).toBe("Custom Gaming PC");
    expect(productTitle("  ", "Custom Gaming PC")).toBe("Custom Gaming PC");
  });
});
