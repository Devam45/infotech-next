"use client";

/**
 * What a product looks like: its real photo, else a sample picture that says it is
 * one, else the brand on a plate. Fills its parent, which must be `relative`.
 */

import Image from "next/image";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { PhotoPlate } from "./PhotoPlate";

export function ProductPicture({
  photo,
  sample,
  title,
  brand,
  sizes,
  priority,
  labelled = true,
  className,
  plateClassName,
}: {
  photo: string | null;
  sample: string | null;
  title: string;
  brand: string;
  sizes: string;
  priority?: boolean;
  /** False only where the caller itself writes "Sample picture" beside a small one. */
  labelled?: boolean;
  className?: string;
  plateClassName?: string;
}) {
  const { t } = useI18n();
  const src = photo ?? sample;
  if (!src)
    return <PhotoPlate brand={brand} label={t.common.photoOnRequest} className={plateClassName} />;
  return (
    <>
      <Image
        src={src}
        alt={title}
        fill
        priority={priority}
        sizes={sizes}
        className={cn("object-cover", className)}
      />
      {!photo && labelled && (
        <span className="absolute bottom-2 left-2 rounded-md bg-paper px-2 py-0.5 text-[13px] leading-5 text-ink-soft">
          {t.common.samplePicture}
        </span>
      )}
    </>
  );
}
