"use client";

import { useState, useRef } from "react";
import imageCompression from "browser-image-compression";
import { useRouter } from "next/navigation";
import { Upload, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ProductImage } from "@/ports/types";

interface Props {
  productId: string;
  initialImages: Array<ProductImage & { url: string }>;
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
/** Browser-side compression target — ≤500KB, max 1920px on the long edge. */
const COMPRESS_OPTIONS = {
  maxSizeMB: 0.5,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
};

export function ProductImagesPanel({ productId, initialImages }: Props) {
  const [images, setImages] = useState(initialImages);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFiles(fileList: FileList) {
    setError(null);
    setUploading(true);
    try {
      for (const original of Array.from(fileList)) {
        const compressed = await imageCompression(original, COMPRESS_OPTIONS);
        const fd = new FormData();
        fd.append("file", compressed, original.name);

        const res = await fetch(`/api/admin/products/${productId}/images`, {
          method: "POST",
          body: fd,
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `Upload failed (${res.status})`);
        }
        const json = (await res.json()) as { image: ProductImage; url: string };
        setImages((prev) => [...prev, { ...json.image, url: json.url }]);
      }
      // Revalidate edit page in case other server-rendered bits need refresh.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleDelete(imageId: string) {
    if (!confirm("Remove this image?")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}/images/${imageId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Delete failed (${res.status})`);
      }
      setImages((prev) => prev.filter((img) => img.id !== imageId));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Images</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-1 h-4 w-4" />
          )}
          {uploading ? "Uploading…" : "Add images"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {images.length === 0 ? (
        <p className="rounded-md border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
          No images yet. Add up to several photos — they&apos;ll be compressed in your browser
          before upload.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative aspect-square overflow-hidden rounded-md border border-gray-200 bg-white"
            >
              {/* Using <img> not next/image — these are off-domain URLs from Supabase */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt_text ?? ""} className="h-full w-full object-cover" />
              {img.is_primary && (
                <span className="absolute left-1 top-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Primary
                </span>
              )}
              <button
                type="button"
                onClick={() => handleDelete(img.id)}
                aria-label="Remove image"
                className="absolute right-1 top-1 rounded-md bg-white/90 p-1 text-red-700 opacity-0 shadow transition-opacity hover:bg-white group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-500">
        Photos are compressed in your browser to ≤500KB before upload (max 1920px on the long edge).
        Supported: JPEG, PNG, WebP, GIF.
      </p>
    </div>
  );
}
