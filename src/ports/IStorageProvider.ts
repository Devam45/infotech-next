/**
 * Port for file storage operations.
 *
 * Implementations:
 * - SupabaseStorageAdapter (default, 1GB free tier)
 * - (future) CloudflareR2StorageAdapter
 * - (future) S3StorageAdapter
 *
 * Used by ProductService and GalleryService in core/ to persist
 * product images and repair before/after photos.
 *
 * Files are organized in buckets (top-level containers) and paths
 * within them. Example bucket layout:
 *   - "products" bucket → "iphone-14/main.jpg", "iphone-14/back.jpg"
 *   - "gallery" bucket   → "before-after/2026-04-laptop-screen.jpg"
 */
export interface IStorageProvider {
  /**
   * Upload a file to the given bucket and path.
   *
   * @param bucket - The bucket name (e.g., "products", "gallery")
   * @param path - File path within the bucket (e.g., "iphone-14/main.jpg")
   * @param file - File contents and metadata
   * @returns The public URL where the file can be accessed
   * @throws StorageError if upload fails or quota exceeded
   * @throws ValidationError if file size or mime type is invalid
   */
  upload(bucket: string, path: string, file: FileUpload): Promise<UploadResult>;

  /**
   * Get a publicly accessible URL for an existing file.
   * Used when retrieving stored files for display in the UI.
   *
   * @param bucket - The bucket name
   * @param path - File path within the bucket
   * @returns The public URL (the file does not need to exist for this to succeed)
   */
  getPublicUrl(bucket: string, path: string): string;

  /**
   * Delete a file from storage.
   * Safe to call even if the file does not exist (idempotent).
   *
   * @param bucket - The bucket name
   * @param path - File path within the bucket
   * @throws StorageError if delete fails for a reason other than not-found
   */
  delete(bucket: string, path: string): Promise<void>;

  /**
   * List files in a bucket, optionally filtered by a path prefix.
   * Useful for admin views that show all files in a folder.
   *
   * @param bucket - The bucket name
   * @param prefix - Optional path prefix (e.g., "iphone-14/" lists all files in that folder)
   * @returns Array of stored file metadata, empty array if nothing found
   * @throws StorageError if bucket does not exist
   */
  list(bucket: string, prefix?: string): Promise<StoredFile[]>;
}

/**
 * File contents and metadata for upload.
 */
export interface FileUpload {
  /** The raw file bytes (from a form upload, fetched URL, or generated buffer) */
  data: Buffer | Uint8Array;
  /** MIME type, e.g., "image/jpeg", "image/png", "application/pdf" */
  contentType: string;
  /**
   * If true, replaces an existing file at the same path.
   * If false (default), throws if path is already taken.
   */
  upsert?: boolean;
}

/**
 * Result of a successful upload.
 */
export interface UploadResult {
  /** Public URL where the file can be accessed */
  url: string;
  /** Path within the bucket (echoed back for confirmation) */
  path: string;
  /** Size in bytes */
  size: number;
}

/**
 * Metadata for a file in storage.
 * Returned by list() — does not include the actual file contents.
 */
export interface StoredFile {
  /** Path within the bucket */
  path: string;
  /** Size in bytes */
  size: number;
  /** MIME type if known */
  contentType?: string;
  /** When the file was uploaded */
  createdAt: Date;
  /** When the file was last modified (Supabase upsert updates this) */
  updatedAt: Date;
}
