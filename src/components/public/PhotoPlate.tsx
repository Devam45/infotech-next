/**
 * A product without a photo: its brand painted large as a dealer sign, with
 * "Photo on request" — never a stand-in image. The same brand always gets
 * the same paint.
 */

import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

/** Oil-paint colours a sign writer would keep open; all carry white letters. */
export const PAINTS = ["#0a6fae", "#6e1536", "#2f6b2a", "#8f2d25", "#1f3f8f", "#5a3a12"];

export function paintFor(brand: string): string {
  let sum = 0;
  for (const ch of brand) sum += ch.codePointAt(0) ?? 0;
  return PAINTS[sum % PAINTS.length]!;
}

export function PhotoPlate({
  brand,
  label,
  className,
}: {
  brand: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between p-5 text-white shadow-[inset_0_0_0_6px_rgb(255_255_255/0.16)]",
        className,
      )}
      style={{ background: paintFor(brand) }}
    >
      <span className="line-clamp-3 font-display text-[clamp(1.9rem,5vw,3rem)] leading-none [text-shadow:2px_2px_0_rgb(0_0_0/0.4)]">
        {brand}
      </span>
      <span className="mt-2 inline-flex items-center gap-2 text-[15px] font-bold">
        <Camera className="h-4 w-4" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}
