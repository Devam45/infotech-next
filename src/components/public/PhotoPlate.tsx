/**
 * A product without a photo: its brand set large on a demo-screen
 * wallpaper (as on the home page's laptops), with "Photo on request" —
 * never a stand-in image. The same brand always gets the same wallpaper.
 */

import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { HUE_VARS, type Hue } from "@/components/public/table/DemoLaptop";

const HUES: Hue[] = ["coral", "violet", "mint", "sunset"];

export function hueFor(brand: string): Hue {
  let sum = 0;
  for (const ch of brand) sum += ch.codePointAt(0) ?? 0;
  return HUES[sum % HUES.length]!;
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
        "wallpaper flex h-full flex-col items-start justify-end p-5 text-white",
        className,
      )}
      style={HUE_VARS[hueFor(brand)]}
    >
      <span className="line-clamp-2 font-display text-[clamp(2rem,5vw,3rem)] font-extrabold uppercase leading-none">
        {brand}
      </span>
      <span className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-white/90">
        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}
