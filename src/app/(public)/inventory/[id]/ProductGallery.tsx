"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { PhotoPlate } from "@/components/public/PhotoPlate";

interface GalleryImage {
  id: string;
  url: string;
  isPrimary: boolean;
}

interface Props {
  images: GalleryImage[];
  productName: string;
  /** Shown on the plate when there are no photos. */
  brand: string;
}

export function ProductGallery({ images, productName, brand }: Props) {
  const { t } = useI18n();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close lightbox on Escape; navigate with arrow keys
  useEffect(() => {
    if (!lightboxOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft") setSelectedIdx((i) => (i - 1 + images.length) % images.length);
      if (e.key === "ArrowRight") setSelectedIdx((i) => (i + 1) % images.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, images.length]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (!lightboxOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [lightboxOpen]);

  if (images.length === 0) {
    return (
      <div className="aspect-[4/3] overflow-hidden rounded-3xl">
        <PhotoPlate brand={brand} label={t.common.photoOnRequest} className="p-6 sm:p-8" />
      </div>
    );
  }

  const selected = images[selectedIdx];

  return (
    <div>
      {/* Main image */}
      <div className="surface group relative aspect-[4/3] overflow-hidden rounded-3xl">
        <Image
          src={selected.url}
          alt={`${productName} — ${interpolate(t.product.thumbnail, { n: selectedIdx + 1 })}`}
          fill
          className="object-contain"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
        />
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper text-ink opacity-0 shadow-soft transition-opacity duration-200 hover:bg-paper group-hover:opacity-100"
          aria-label={t.product.gallery}
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="mt-4 grid grid-cols-5 gap-2 sm:gap-3">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`relative aspect-square overflow-hidden rounded-xl bg-paper transition-opacity ${
                idx === selectedIdx
                  ? "outline outline-[3px] outline-brand"
                  : "opacity-70 hover:opacity-100"
              }`}
              aria-label={interpolate(t.product.thumbnail, { n: idx + 1 })}
              aria-current={idx === selectedIdx ? "true" : undefined}
            >
              <Image src={img.url} alt="" fill className="object-cover" sizes="100px" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox — only renders client-side */}
      {mounted && lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.product.gallery}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            aria-label={t.common.close}
          >
            <X className="h-6 w-6" />
          </button>

          {/* Prev/Next — only when more than 1 image */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIdx((i) => (i - 1 + images.length) % images.length);
                }}
                className="absolute left-4 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                aria-label={t.common.previous}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIdx((i) => (i + 1) % images.length);
                }}
                className="absolute right-4 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                aria-label={t.common.next}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          {/* Image (stopPropagation so clicking the image doesn't close) */}
          <div className="relative h-[90vh] w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <Image
              src={selected.url}
              alt={`${productName} — ${interpolate(t.product.thumbnail, { n: selectedIdx + 1 })}`}
              fill
              className="object-contain"
              sizes="90vw"
            />
          </div>

          {/* Counter */}
          {images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-4 py-1.5 text-sm text-white">
              {selectedIdx + 1} / {images.length}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
