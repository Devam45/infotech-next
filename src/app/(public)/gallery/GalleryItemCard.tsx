import { Laptop, Monitor, Printer, Camera } from "lucide-react";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import type { GalleryItem, DeviceType } from "@/ports/types";

interface Props {
  item: GalleryItem;
  beforeUrl: string;
  afterUrl: string;
}

const DEVICE_META: Record<DeviceType, { label: string; icon: typeof Laptop }> = {
  laptop: { label: "Laptop", icon: Laptop },
  desktop: { label: "Desktop", icon: Monitor },
  printer: { label: "Printer", icon: Printer },
  cctv: { label: "CCTV", icon: Camera },
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", { year: "numeric", month: "short" });
}

export function GalleryItemCard({ item, beforeUrl, afterUrl }: Props) {
  const device = DEVICE_META[item.device_type];
  const DeviceIcon = device?.icon ?? Laptop;
  const altText = item.title || `${device?.label ?? "Device"} repair`;

  return (
    <article className="rounded-3xl border border-slate-200/60 bg-white/70 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40 sm:p-6">
      <BeforeAfterSlider beforeUrl={beforeUrl} afterUrl={afterUrl} alt={altText} />

      {/* Metadata */}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-brand-accent">
            <DeviceIcon className="h-3 w-3" />
            {device?.label ?? "Repair"}
          </div>
          <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
            {item.title}
          </h3>
          {item.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.description}
            </p>
          )}
        </div>
        <p className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
          {formatDate(item.created_at)}
        </p>
      </div>
    </article>
  );
}
