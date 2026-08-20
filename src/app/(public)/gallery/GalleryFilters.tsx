"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Laptop, Monitor, Printer, Camera, Layers } from "lucide-react";
import type { DeviceType } from "@/ports/types";

interface Counts {
  all: number;
  laptop: number;
  desktop: number;
  printer: number;
  cctv: number;
}

interface Props {
  counts: Counts;
}

const FILTERS: Array<{ key: "all" | DeviceType; label: string; icon: typeof Laptop }> = [
  { key: "all", label: "All", icon: Layers },
  { key: "laptop", label: "Laptops", icon: Laptop },
  { key: "desktop", label: "Desktops", icon: Monitor },
  { key: "printer", label: "Printers", icon: Printer },
  { key: "cctv", label: "CCTV", icon: Camera },
];

export function GalleryFilters({ counts }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentFilter = mounted ? (searchParams.get("device") ?? "all") : "all";

  function setFilter(key: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (key === "all") {
      params.delete("device");
    } else {
      params.set("device", key);
    }
    startTransition(() => {
      const qs = params.toString();
      router.push(qs ? `/gallery?${qs}` : "/gallery");
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {FILTERS.map((f) => {
        const Icon = f.icon;
        const count = counts[f.key];
        const isActive = currentFilter === f.key;
        const isDisabled = count === 0 && f.key !== "all";

        return (
          <button
            key={f.key}
            type="button"
            onClick={() => !isDisabled && setFilter(f.key)}
            disabled={isDisabled}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
              isActive
                ? "border-brand-accent bg-brand-accent text-white shadow-md"
                : isDisabled
                  ? "border-slate-200/40 bg-white/30 text-slate-400 dark:border-slate-700/40 dark:bg-slate-800/30 dark:text-slate-600"
                  : "border-slate-200/60 bg-white/70 text-slate-700 shadow-sm backdrop-blur-md hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-200"
            }`}
          >
            <Icon className="h-4 w-4" />
            {f.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                isActive ? "bg-white/20" : "bg-slate-100 dark:bg-slate-700/60"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
