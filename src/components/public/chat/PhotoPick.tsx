"use client";

/** Opens the phone's camera or gallery, or the file window on a computer. */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PhotoPick({
  label,
  onPhoto,
  className,
  children,
}: {
  label: string;
  onPhoto: (photo: File) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      title={label}
      className={cn(
        "relative cursor-pointer outline-2 outline-offset-2 outline-aqua [&:has(:focus-visible)]:outline",
        className,
      )}
    >
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        className="sr-only"
        onChange={(e) => {
          const photo = e.target.files?.[0];
          e.target.value = ""; // the same photo can be chosen again
          if (photo) onPhoto(photo);
        }}
      />
      {children}
    </label>
  );
}
