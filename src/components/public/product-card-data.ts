/**
 * Server-side projection of a Product into the data a public product card
 * renders. Lives outside the "use client" card module so server components
 * can call it (client modules only export references, not functions).
 */

import type { Product } from "@/ports/types";
import { publicPrices } from "@/infrastructure/public-prices";
import { samplePicture } from "@/lib/sample-pictures";

export interface ProductCardData {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  condition: Product["condition"];
  isFeatured: boolean;
  inStock: boolean;
  priceMin: number | null;
  priceMax: number | null;
  keySpecs: Array<[string, string]>;
  /** The real photo. */
  imageUrl: string | null;
  /** Shown, with a label, while there is no real photo. */
  sampleUrl: string | null;
}

const MAX_SPECS = 3;

export function toProductCardData(
  product: Product,
  imageUrl: string | null,
  categorySlug: string | undefined,
): ProductCardData {
  const { price_min, price_max } = publicPrices(product);
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    model: product.model,
    condition: product.condition,
    isFeatured: product.is_featured,
    inStock: product.quantity > 0,
    priceMin: price_min,
    priceMax: price_max,
    keySpecs: Object.entries(product.specs ?? {})
      .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
      .slice(0, MAX_SPECS)
      .map(([k, v]) => [k, String(v)]),
    imageUrl,
    sampleUrl: samplePicture(product.id, categorySlug),
  };
}
