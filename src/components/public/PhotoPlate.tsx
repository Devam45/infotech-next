/**
 * A product without a photo: its brand large on a loud colour, with
 * "Photo on request" — never a stand-in image. The same brand always gets
 * the same colour.
 */

import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

/** The site's loud colours, each with the text that reads on it. */
export const PAINTS = [
  { background: "#2b3cff", color: "#ffffff" },
  { background: "#c9ff3b", color: "#12112b" },
  { background: "#ff9edb", color: "#12112b" },
  { background: "#ff623e", color: "#12112b" },
  { background: "#5fd7ff", color: "#12112b" },
  { background: "#12112b", color: "#ffffff" },
];

export function paintFor(brand: string) {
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
      className={cn("flex h-full flex-col justify-between p-5", className)}
      style={paintFor(brand)}
    >
      <span className="line-clamp-3 font-display text-[clamp(2.4rem,6vw,3.75rem)] leading-[0.9]">
        {brand}
      </span>
      <span className="mt-2 inline-flex items-center gap-2 text-[15px] font-bold">
        <Camera className="h-4 w-4" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}
