/**
 * Supabase Storage implementation of IStorageProvider.
 *
 * Buckets (created by migration, both PUBLIC):
 *   - product-images   (product photos)
 *   - repair-gallery   (before/after repair shots)
 *
 * Public buckets mean getPublicUrl returns a directly-accessible URL with no
 * signing. Writes use the service-role client (trusted server-side); the
 * public read is handled by the bucket's RLS policy.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  IStorageProvider,
  FileUpload,
  UploadResult,
  StoredFile,
} from "@/ports/IStorageProvider";
import { ValidationError, ExternalServiceError } from "@/lib/errors";
import { getSupabaseAdminClient } from "@/adapters/repository/supabase/client";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export class SupabaseStorageAdapter implements IStorageProvider {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? getSupabaseAdminClient();
  }

  async upload(bucket: string, path: string, file: FileUpload): Promise<UploadResult> {
    if (file.data.length === 0) {
      throw new ValidationError("Cannot upload an empty file");
    }
    if (file.data.length > MAX_FILE_BYTES) {
      throw new ValidationError(`File exceeds ${MAX_FILE_BYTES} bytes (got ${file.data.length})`);
    }
    if (!ALLOWED_TYPES.includes(file.contentType)) {
      throw new ValidationError(`Unsupported content type: ${file.contentType}`);
    }

    const { error } = await this.db.storage.from(bucket).upload(path, file.data, {
      contentType: file.contentType,
      upsert: file.upsert ?? false,
    });

    if (error) {
      // Duplicate path without upsert -> validation-style conflict.
      if (/exists|duplicate/i.test(error.message)) {
        throw new ValidationError(
          `File already exists at ${bucket}/${path} (use upsert to replace)`,
        );
      }
      throw new ExternalServiceError("supabase-storage", `upload failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }

    return {
      url: this.getPublicUrl(bucket, path),
      path,
      size: file.data.length,
    };
  }

  getPublicUrl(bucket: string, path: string): string {
    // Synchronous; works for public buckets. File need not exist.
    const { data } = this.db.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  async delete(bucket: string, path: string): Promise<void> {
    const { error } = await this.db.storage.from(bucket).remove([path]);
    // Supabase remove() is idempotent — removing a missing file is not an error.
    if (error) {
      throw new ExternalServiceError("supabase-storage", `delete failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }
  }

  async list(bucket: string, prefix?: string): Promise<StoredFile[]> {
    const { data, error } = await this.db.storage.from(bucket).list(prefix ?? "", {
      limit: 1000,
      sortBy: { column: "name", order: "asc" },
    });

    if (error) {
      throw new ExternalServiceError("supabase-storage", `list failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }

    // Supabase returns folder placeholders (id === null); keep only real files.
    return (data ?? [])
      .filter((obj) => (obj as { id?: string | null }).id !== null)
      .map((obj): StoredFile => {
        const meta = obj as {
          name: string;
          created_at?: string;
          updated_at?: string;
          metadata?: { size?: number; mimetype?: string };
        };
        const fullPath = prefix ? `${prefix.replace(/\/$/, "")}/${meta.name}` : meta.name;
        return {
          path: fullPath,
          size: meta.metadata?.size ?? 0,
          contentType: meta.metadata?.mimetype,
          createdAt: new Date(meta.created_at ?? Date.now()),
          updatedAt: new Date(meta.updated_at ?? meta.created_at ?? Date.now()),
        };
      });
  }
}
