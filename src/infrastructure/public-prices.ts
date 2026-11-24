/**
 * What public pages may show of a product's price. While PRICES_ON_REQUEST is
 * on (the owner is updating prices) they get none and show "Price on request";
 * the admin keeps reading the real prices from the repository.
 */

import type { Product } from "@/ports/types";
import { env } from "./env";

export function publicPrices<T extends Pick<Product, "price_min" | "price_max">>(product: T): T {
  return env.PRICES_ON_REQUEST ? { ...product, price_min: null, price_max: null } : product;
}
