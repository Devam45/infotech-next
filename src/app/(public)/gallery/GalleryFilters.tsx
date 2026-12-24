"use client";

import type { DeviceType } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { PillTabs } from "@/components/public/ui/PillTabs";

export type GalleryCounts = Record<"all" | DeviceType, number>;

const KEYS = ["all", "laptop", "desktop", "printer", "cctv"] as const;

export function GalleryFilters({
  counts,
  active,
}: {
  counts: GalleryCounts;
  active: "all" | DeviceType;
}) {
  const { t } = useI18n();
  // Only offer filters that lead somewhere (the active one always stays).
  const shown = KEYS.filter((key) => key === "all" || key === active || counts[key] > 0);
  if (shown.length <= 1) return null;

  return (
    <PillTabs
      label={t.gallery.filters}
      items={shown.map((key) => ({
        key,
        label: `${key === "all" ? t.gallery.all : t.gallery.devices[key]} (${counts[key]})`,
        href: key === "all" ? "/gallery" : `/gallery?device=${key}`,
      }))}
      value={active}
    />
  );
}
