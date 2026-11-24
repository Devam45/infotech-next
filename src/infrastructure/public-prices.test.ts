import { describe, expect, it, vi } from "vitest";

const flags = vi.hoisted(() => ({ PRICES_ON_REQUEST: false }));
vi.mock("./env", () => ({ env: flags }));

import { publicPrices } from "./public-prices";

describe("publicPrices", () => {
  const product = { id: "p1", price_min: 64000, price_max: 68000 };

  it("keeps the prices normally", () => {
    flags.PRICES_ON_REQUEST = false;
    expect(publicPrices(product)).toEqual(product);
  });

  it("drops them while prices are on request, leaving the product itself unchanged", () => {
    flags.PRICES_ON_REQUEST = true;
    expect(publicPrices(product)).toEqual({ id: "p1", price_min: null, price_max: null });
    expect(product.price_min).toBe(64000);
  });
});
