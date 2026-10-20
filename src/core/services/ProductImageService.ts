/**
 * ProductImageService — orchestrates image upload, listing, and deletion.
 *
 * Each image is two artifacts: bytes in storage + a row in product_images.
 * The service keeps them consistent — add does upload-then-insert, remove
 * does delete-row-then-delete-blob. If the second step fails on remove we
 * log it but still report success, because the row not existing is the
 * stronger guarantee (UI no longer shows it).
 *
 * The bucket name is hardcoded — there's only one image bucket for products
 * and it's a deployment detail, not a per-call parameter.
 */

import type { IProductImageRepository } from "@/ports/IRepository";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { ProductImage } from "@/ports/types";
import { logger } from "@/lib/logger";

const BUCKET = "product-images";
/** Server-side ceiling — defense in depth. Browser already compresses to ≤500KB. */
const MAX_BYTES = 1_000_000;

export interface AddImageInput {
  productId: string;
  data: Buffer;
  contentType: string;
  altText?: string | null;
  isPrimary?: boolean;
}

export class ProductImageService {
  constructor(
    private readonly repo: IProductImageRepository,
    private readonly storage: IStorageProvider,
  ) {}

  async list(productId: string): Promise<ProductImage[]> {
    return this.repo.findByProductId(productId);
  }

  async add(input: AddImageInput): Promise<ProductImage> {
    if (input.data.length === 0) {
      throw new Error("Empty file");
    }
    if (input.data.length > MAX_BYTES) {
      throw new Error(
        `File exceeds ${MAX_BYTES} bytes (got ${input.data.length}). ` +
          `Client compression should keep it under 500KB.`,
      );
    }

    const ext =
      input.contentType === "image/png"
        ? "png"
        : input.contentType === "image/webp"
          ? "webp"
          : input.contentType === "image/gif"
            ? "gif"
            : "jpg";
    const path = `${input.productId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    // Determine current count for sort_order + is_primary.
    const existing = await this.repo.findByProductId(input.productId);

    // 1. Upload bytes first; if this fails, we have no orphan DB row.
    await this.storage.upload(BUCKET, path, {
      data: input.data,
      contentType: input.contentType,
      upsert: false,
    });

    // 2. Insert the metadata row.
    try {
      return await this.repo.create({
        product_id: input.productId,
        storage_path: path,
        alt_text: input.altText ?? null,
        is_primary: input.isPrimary ?? existing.length === 0,
        sort_order: existing.length,
      });
    } catch (err) {
      // Compensating action: row insert failed, so the blob is now orphaned.
      logger.error("[ProductImageService.add] row insert failed; cleaning up blob", {
        path,
        err,
      });
      try {
        await this.storage.delete(BUCKET, path);
      } catch (cleanupErr) {
        logger.error("[ProductImageService.add] orphan cleanup failed", {
          path,
          cleanupErr,
        });
      }
      throw err;
    }
  }

  async remove(imageId: string): Promise<void> {
    const row = await this.repo.findById(imageId);
    if (!row) return; // Idempotent.

    // Row first — the strong guarantee. If storage deletion fails, the UI
    // will at least no longer reference a dead image.
    await this.repo.delete(imageId);
    try {
      await this.storage.delete(BUCKET, row.storage_path);
    } catch (err) {
      logger.warn("[ProductImageService.remove] storage delete failed, row already gone", {
        imageId,
        storagePath: row.storage_path,
        err,
      });
    }
  }

  /**
   * Primary image URL per product id (first is_primary, else first by
   * sort order). Products without images are omitted from the map.
   */
  async primaryImageUrls(productIds: string[]): Promise<Record<string, string>> {
    const images = await this.repo.findByProductIds(productIds);
    const chosen = new Map<string, (typeof images)[number]>();
    for (const img of images) {
      const current = chosen.get(img.product_id);
      if (!current || (img.is_primary && !current.is_primary)) chosen.set(img.product_id, img);
    }
    const urls: Record<string, string> = {};
    for (const [productId, img] of chosen) urls[productId] = this.getUrl(img.storage_path);
    return urls;
  }

  /** Public URL for the bucket+path. Synchronous — bucket is public. */
  getUrl(storagePath: string): string {
    return this.storage.getPublicUrl(BUCKET, storagePath);
  }
}
