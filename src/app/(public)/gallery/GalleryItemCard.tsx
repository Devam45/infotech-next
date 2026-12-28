import type { GalleryItem } from "@/ports/types";
import { getI18n } from "@/i18n/server";
import { LOCALE_META } from "@/i18n/config";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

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
  const deviceLabel = t.gallery.device[item.device_type];
  const date = new Intl.DateTimeFormat(LOCALE_META[locale].tag, {
    year: "numeric",
    month: "short",
  }).format(new Date(item.created_at));

  return (
    <article className="board rise p-4 sm:p-6">
      <BeforeAfterSlider
        beforeUrl={beforeUrl}
        afterUrl={afterUrl}
        alt={item.title || deviceLabel}
      />
      <h2 className="mt-5 font-display text-2xl">{item.title}</h2>
      {item.description && <p className="mt-2 text-lg">{item.description}</p>}
      <p className="mt-3 text-ink-soft">
        {deviceLabel}, {date}
      </p>
    </article>
  );
}
