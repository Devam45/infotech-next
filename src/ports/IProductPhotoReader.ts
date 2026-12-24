/** Turns photos of one product into a draft the owner checks before saving. */

/** Photos per product: the product itself and its label or box. */
export const MAX_PRODUCT_PHOTOS = 2;

export interface ProductPhoto {
  data: Uint8Array;
  contentType: string;
}

/** Only what the photos show. Price, stock and condition are never drafted. */
export interface ProductDraft {
  name: string | null;
  brand: string | null;
  model: string | null;
  /** One of the category slugs passed in, or null. */
  categorySlug: string | null;
  specs: Array<{ key: string; value: string }>;
  description: string | null;
}

export type ProductPhotoResult =
  { status: "read"; draft: ProductDraft } | { status: "no_product" } | { status: "unavailable" };

export interface IProductPhotoReader {
  read(
    photos: ProductPhoto[],
    categories: Array<{ slug: string; name: string }>,
  ): Promise<ProductPhotoResult>;
}
