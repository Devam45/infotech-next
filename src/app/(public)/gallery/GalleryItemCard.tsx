import { Camera, Laptop, Monitor, Printer } from "lucide-react";
import type { DeviceType, GalleryItem } from "@/ports/types";
import { getI18n } from "@/i18n/server";
import { LOCALE_META } from "@/i18n/config";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

const DEVICE_ICONS: Record<DeviceType, typeof Laptop> = {
  laptop: Laptop,
  desktop: Monitor,
  printer: Printer,
  cctv: Camera,
};

export function GalleryItemCard({
  item,
  beforeUrl,
  afterUrl,
}: {
  item: GalleryItem;
  beforeUrl: string;
  afterUrl: string;
}) {
  const { t, locale } = getI18n();
  const DeviceIcon = DEVICE_ICONS[item.device_type] ?? Laptop;
  const deviceLabel = t.gallery.device[item.device_type];
  const date = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "short",
  }).format(new Date(item.created_at));

  return (
    <article className="rounded-3xl border border-slate-200/60 bg-white/70 p-4 shadow-sm backdrop-blur-md transition-all duration-300 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40 sm:p-6">
      <BeforeAfterSlider
        beforeUrl={beforeUrl}
        afterUrl={afterUrl}
        alt={item.title || deviceLabel}
      />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-brand-accent">
            <DeviceIcon className="h-3 w-3" aria-hidden="true" />
            {deviceLabel}
          </div>
          <h2 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
            {item.title}
          </h2>
          {item.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.description}
            </p>
          )}
        </div>
        <p className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{date}</p>
      </div>
    </article>
  );
}
