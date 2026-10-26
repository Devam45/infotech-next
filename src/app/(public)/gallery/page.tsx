import { PageLaptop } from "@/components/public/table/PageLaptop";
import { container } from "@/infrastructure/container";
import { pageMetadata } from "@/infrastructure/seo";
import { translateTexts } from "@/infrastructure/translation";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import type { DeviceType, GalleryItem } from "@/ports/types";
import { GalleryFilters, type GalleryCounts } from "./GalleryFilters";
import { GalleryItemCard } from "./GalleryItemCard";
import { EmptyState } from "./EmptyState";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.gallery.title,
    description: t.meta.gallery.description,
    path: "/gallery",
  });
}

export const dynamic = "force-dynamic";

const GALLERY_BUCKET = "repair-gallery";
const DEVICES: DeviceType[] = ["laptop", "desktop", "printer", "cctv"];

interface PageProps {
  searchParams: Promise<{ device?: string }>;
}

function resolveImageUrl(path: string): string {
  // Absolute URLs are allowed for externally hosted images.
  if (/^https?:\/\//.test(path)) return path;
  return container.storageProvider.getPublicUrl(GALLERY_BUCKET, path);
}

/** Owner-written titles/descriptions, translated for Hindi/Marathi visitors. */
async function localize(items: GalleryItem[]): Promise<GalleryItem[]> {
  const { locale } = await getI18n();
  const texts = items.flatMap((i) => [i.title, i.description ?? ""]);
  const out = await translateTexts(texts, locale);
  return items.map((item, n) => ({
    ...item,
    title: out[n * 2]!,
    description: item.description ? out[n * 2 + 1]! : null,
  }));
}

export default async function GalleryPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const all = await container.galleryRepository.findAllPublished();

  const counts = Object.fromEntries([
    ["all", all.length],
    ...DEVICES.map((d) => [d, all.filter((i) => i.device_type === d).length]),
  ]) as GalleryCounts;

  const requested = searchParams.device as DeviceType | undefined;
  const device = requested && DEVICES.includes(requested) ? requested : null;
  const filtered = device ? all.filter((i) => i.device_type === device) : all;
  const sorted = await localize(
    [...filtered].sort(
      (a, b) =>
        a.sort_order - b.sort_order ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    ),
  );

  return (
    <div className="wall-sunset">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="flex items-center justify-between gap-10">
          <div className="enter max-w-3xl">
            <h1 className="font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
              {t.gallery.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">{t.gallery.subtitle}</p>
          </div>
          <PageLaptop
            hue="sunset"
            title={`${t.gallery.before} · ${t.gallery.after}`}
            description={t.gallery.subtitle}
          />
        </div>

        {counts.all > 0 && (
          <div className="mt-10">
            <GalleryFilters counts={counts} active={device ?? "all"} />
          </div>
        )}

        {sorted.length > 0 ? (
          <>
            <p className="mt-8 text-center text-[15px] text-ink-soft">
              {sorted.length === 1
                ? t.gallery.countOne
                : interpolate(t.gallery.countMany, { count: sorted.length })}
            </p>
            <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:gap-8">
              {sorted.map((item) => (
                <GalleryItemCard
                  key={item.id}
                  item={item}
                  beforeUrl={resolveImageUrl(item.before_image_path)}
                  afterUrl={resolveImageUrl(item.after_image_path)}
                />
              ))}
            </div>
          </>
        ) : (
          <EmptyState isFiltered={device !== null} />
        )}
      </div>
    </div>
  );
}
