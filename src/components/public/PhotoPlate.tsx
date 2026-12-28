/**
 * A product without a photo: its brand on a quiet plate, with "Photo on
 * request" — never a stand-in image. Every brand gets the same plate.
 */

import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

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
    <div className={cn("flex h-full flex-col justify-between bg-mist p-5 text-ink", className)}>
      <span className="line-clamp-3 font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-none text-aqua">
        {brand}
      </span>
      <span className="mt-2 inline-flex items-center gap-2 text-[15px] text-ink-soft">
        <Camera className="h-4 w-4" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}
