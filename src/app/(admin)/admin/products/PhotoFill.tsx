"use client";

/**
 * "Fill in from photos" on the new-product page: the AI reads up to two photos
 * (the product, its label) and fills the empty fields. Nothing is saved here.
 * Labels often show serial numbers, so only the first photo is marked for the
 * website; the owner ticks the other if it should be public.
 */

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { MAX_PRODUCT_PHOTOS, type ProductDraft } from "@/ports/IProductPhotoReader";

export type PhotoDraft = Omit<ProductDraft, "categorySlug"> & { category_id: string | null };

interface Photo {
  file: File;
  url: string;
  onSite: boolean;
}

interface Props {
  onDraft: (draft: PhotoDraft) => void;
  /** The photos to put on the website when the product is saved. */
  onSitePhotos: (files: File[]) => void;
}

const COMPRESS_OPTIONS = { maxSizeMB: 0.5, maxWidthOrHeight: 1920, useWebWorker: true };

export function PhotoFill({ onDraft, onSitePhotos }: Props) {
  const { t } = useI18n();
  const f = t.admin.photoFill;
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Free the previews when the page closes; removed ones are freed on removal.
  const latest = useRef(photos);
  latest.current = photos;
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  function change(next: Photo[]) {
    setPhotos(next);
    onSitePhotos(next.filter((p) => p.onSite).map((p) => p.file));
  }

  async function add(files: File[]) {
    setMessage(null);
    setBusy(true);
    try {
      const room = files.slice(0, MAX_PRODUCT_PHOTOS - photos.length);
      const added: Photo[] = [];
      for (const [i, original] of room.entries()) {
        const small = await imageCompression(original, COMPRESS_OPTIONS);
        const file = new File([small], original.name, { type: small.type });
        added.push({ file, url: URL.createObjectURL(file), onSite: photos.length + i === 0 });
      }
      change([...photos, ...added]);
    } catch {
      setMessage({ ok: false, text: f.badImage });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function read() {
    setMessage(null);
    setBusy(true);
    try {
      const body = new FormData();
      for (const p of photos) body.append("file", p.file);
      const res = await fetch("/api/admin/products/from-photo", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) {
        const text = { no_product: f.noProduct, bad_image: f.badImage }[json.code as string];
        setMessage({ ok: false, text: text ?? f.unavailable });
        return;
      }
      onDraft(json as PhotoDraft);
      setMessage({ ok: true, text: f.done });
    } catch {
      setMessage({ ok: false, text: f.unavailable });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="photo-fill-title"
      className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4"
    >
      <div>
        <h2 id="photo-fill-title" className="font-semibold">
          {f.title}
        </h2>
        <p className="text-[13px] text-muted-foreground">{f.hint}</p>
      </div>

      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-4">
          {photos.map((p, i) => (
            <li key={p.url} className="w-32 space-y-1.5">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a served image */}
                <img
                  src={p.url}
                  alt={interpolate(f.photoAlt, { n: i + 1 })}
                  className="h-24 w-32 rounded-lg border border-border bg-card object-contain"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute right-1 top-1 h-8 w-8 rounded-full"
                  disabled={busy}
                  aria-label={interpolate(f.removePhoto, { n: i + 1 })}
                  onClick={() => {
                    URL.revokeObjectURL(p.url);
                    change(photos.filter((x) => x !== p));
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={p.onSite}
                  onChange={(e) =>
                    change(photos.map((x) => (x === p ? { ...x, onSite: e.target.checked } : x)))
                  }
                />
                {f.onSite}
              </label>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        aria-label={f.add}
        onChange={(e) => void add(Array.from(e.target.files ?? []))}
      />
      <div className="flex flex-wrap items-center gap-2">
        {photos.length < MAX_PRODUCT_PHOTOS && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {f.add}
          </Button>
        )}
        {photos.length > 0 && (
          <Button type="button" disabled={busy} onClick={() => void read()}>
            {busy ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            {busy ? f.reading : f.fill}
          </Button>
        )}
      </div>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={
            message.ok
              ? "text-sm text-emerald-700 dark:text-emerald-300"
              : "text-sm text-red-700 dark:text-red-300"
          }
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
