"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Laptop, Layers, Monitor, Printer } from "lucide-react";
import type { DeviceType } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export type GalleryCounts = Record<"all" | DeviceType, number>;

const FILTERS: Array<{ key: "all" | DeviceType; icon: typeof Laptop }> = [
  { key: "all", icon: Layers },
  { key: "laptop", icon: Laptop },
  { key: "desktop", icon: Monitor },
  { key: "printer", icon: Printer },
  { key: "cctv", icon: Camera },
];

export function GalleryFilters({
  counts,
  active,
}: {
  counts: GalleryCounts;
  active: "all" | DeviceType;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [, startTransition] = useTransition();
  // Only offer filters that lead somewhere (the active one always stays).
  const shown = FILTERS.filter(({ key }) => key === "all" || key === active || counts[key] > 0);
  if (shown.length <= 1) return null;

  return (
    <div role="group" aria-label={t.gallery.filters} className="flex flex-wrap items-center gap-2">
      {shown.map(({ key, icon: Icon }) => {
        const count = counts[key];
        const isActive = active === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isActive}
            onClick={() =>
              startTransition(() =>
                router.push(key === "all" ? "/gallery" : `/gallery?device=${key}`),
              )
            }
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-medium transition-colors",
              isActive
                ? "bg-brand text-brand-ink shadow-glow"
                : "border border-line/70 bg-paper text-ink hover:bg-sheet",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {key === "all" ? t.gallery.all : t.gallery.devices[key]}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[13px] font-semibold",
                isActive ? "bg-paper text-ink" : "bg-sheet",
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
