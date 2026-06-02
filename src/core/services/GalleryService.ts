/**
 * GalleryService — orchestrates paired (before/after) image uploads + row insert.
 *
 * Why a service: a gallery item is two storage uploads + one DB row, and any
 * partial state is incoherent (a row with only one image is useless). The
 * service uploads both bytes first, then creates the row. If anything fails
 * along the way, it compensates by cleaning up the uploaded blobs.
 *
 * The bucket name is hardcoded — there's only one gallery bucket and it's a
 * deployment detail, not a per-call parameter.
 */

import type { IGalleryRepository } from "@/ports/IRepository";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { GalleryItem, GalleryItemInput, DeviceType } from "@/ports/types";
import { logger } from "@/lib/logger";

const BUCKET = "repair-gallery";
/** Server-side ceiling — defense in depth. Browser compresses to ≤500KB. */
const MAX_BYTES = 1_000_000;

export interface CreateGalleryItemInput {
  title: string;
  description: string | null;
  device_type: DeviceType;
  is_published: boolean;
  sort_order: number;
  before: { data: Buffer; contentType: string };
  after: { data: Buffer; contentType: string };
}

export class GalleryService {
  constructor(
    private readonly repo: IGalleryRepository,
    private readonly storage: IStorageProvider,
  ) {}

  async list(): Promise<GalleryItem[]> {
    return this.repo.findAll();
  }

  async create(input: CreateGalleryItemInput): Promise<GalleryItem> {
    this.assertImage(input.before, "before");
    this.assertImage(input.after, "after");

    const id = crypto.randomUUID();
    const beforePath = this.makePath(id, "before", input.before.contentType);
    const afterPath = this.makePath(id, "after", input.after.contentType);

    // 1. Upload both blobs first. If either fails, clean up whichever succeeded.
    let beforeUploaded = false;
    try {
      await this.storage.upload(BUCKET, beforePath, {
        data: input.before.data,
        contentType: input.before.contentType,
        upsert: false,
      });
      beforeUploaded = true;
      await this.storage.upload(BUCKET, afterPath, {
        data: input.after.data,
        contentType: input.after.contentType,
        upsert: false,
      });
    } catch (err) {
      if (beforeUploaded) {
        await this.safeDelete(beforePath);
      }
      throw err;
    }

    // 2. Insert the row referencing both paths. If insert fails, clean both blobs.
    const data: GalleryItemInput = {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      device_type: input.device_type,
      before_image_path: beforePath,
      after_image_path: afterPath,
      is_published: input.is_published,
      sort_order: input.sort_order,
    };

    try {
      return await this.repo.create(data);
    } catch (err) {
      logger.error("[GalleryService.create] row insert failed; cleaning up blobs", { err });
      await this.safeDelete(beforePath);
      await this.safeDelete(afterPath);
      throw err;
    }
  }

  async setPublished(id: string, isPublished: boolean): Promise<GalleryItem> {
    return this.repo.update(id, { is_published: isPublished });
  }

  async remove(id: string): Promise<void> {
    const row = await this.repo.findById(id);
    if (!row) return; // idempotent

    // Delete the row first — UI consistency wins. Then sweep storage best-effort.
    await this.repo.delete(id);
    await this.safeDelete(row.before_image_path);
    await this.safeDelete(row.after_image_path);
  }

  getUrl(storagePath: string): string {
    return this.storage.getPublicUrl(BUCKET, storagePath);
  }

  // ----- internals -----

  private assertImage(img: { data: Buffer; contentType: string }, label: string): void {
    if (img.data.length === 0) throw new Error(`Empty ${label} image`);
    if (img.data.length > MAX_BYTES) {
      throw new Error(
        `${label} image exceeds ${MAX_BYTES} bytes (got ${img.data.length}). ` +
          `Client compression should keep it under 500KB.`,
      );
    }
  }

  private makePath(id: string, kind: "before" | "after", contentType: string): string {
    const ext =
      contentType === "image/png"
        ? "png"
        : contentType === "image/webp"
          ? "webp"
          : contentType === "image/gif"
            ? "gif"
            : "jpg";
    return `${id}/${kind}.${ext}`;
  }

  private async safeDelete(path: string): Promise<void> {
    try {
      await this.storage.delete(BUCKET, path);
    } catch (err) {
      logger.warn("[GalleryService.safeDelete] storage delete failed", { path, err });
    }
  }
}
