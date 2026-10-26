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

export async function GalleryItemCard({
  item,
  beforeUrl,
  afterUrl,
}: {
  item: GalleryItem;
  beforeUrl: string;
  afterUrl: string;
}) {
  const { t, locale } = await getI18n();
  const DeviceIcon = DEVICE_ICONS[item.device_type] ?? Laptop;
  const deviceLabel = t.gallery.device[item.device_type];
  const date = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "short",
  }).format(new Date(item.created_at));

  return (
    <article className="rise rounded-3xl border border-line/70 bg-paper p-4 shadow-soft sm:p-6">
      <BeforeAfterSlider
        beforeUrl={beforeUrl}
        afterUrl={afterUrl}
        alt={item.title || deviceLabel}
      />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[13px] font-semibold text-brand">
            <DeviceIcon className="h-3 w-3" aria-hidden="true" />
            {deviceLabel}
          </div>
          <h2 className="mt-2 font-display text-base font-semibold text-ink">{item.title}</h2>
          {item.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{item.description}</p>
          )}
        </div>
        <p className="shrink-0 text-[13px] text-ink-soft">{date}</p>
      </div>
    </article>
  );
}
