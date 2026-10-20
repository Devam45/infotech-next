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

  return (
    <div
      role="group"
      aria-label={t.gallery.filters}
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {FILTERS.map(({ key, icon: Icon }) => {
        const count = counts[key];
        const isActive = active === key;
        const disabled = count === 0 && key !== "all";
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-pressed={isActive}
            onClick={() =>
              startTransition(() =>
                router.push(key === "all" ? "/gallery" : `/gallery?device=${key}`),
              )
            }
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all",
              isActive
                ? "border-brand-accent bg-brand-accent text-white shadow-md"
                : disabled
                  ? "border-slate-200/40 bg-white/30 text-slate-400 dark:border-slate-700/40 dark:bg-slate-800/30 dark:text-slate-600"
                  : "border-slate-200/60 bg-white/70 text-slate-700 shadow-sm backdrop-blur-md hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-200",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {key === "all" ? t.gallery.all : t.gallery.devices[key]}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                isActive ? "bg-white/20" : "bg-slate-100 dark:bg-slate-700/60",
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
