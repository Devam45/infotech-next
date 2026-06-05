import { container } from "@/infrastructure/container";
import type { GalleryItem, DeviceType } from "@/ports/types";
import { GalleryFilters } from "./GalleryFilters";
import { GalleryItemCard } from "./GalleryItemCard";
import { EmptyState } from "./EmptyState";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Repair Gallery — Before & After",
  description:
    "Real before/after photos of laptops, desktops, printers, and CCTV installations we've fixed. The work speaks for itself.",
  path: "/gallery",
});

export const dynamic = "force-dynamic";

// Storage bucket where INF-054 admin gallery uploads land.
// If your project uses a different bucket name, swap this constant.
const GALLERY_BUCKET = "repair-gallery";

interface PageProps {
  searchParams: { device?: string };
}

interface CountsByDevice {
  all: number;
  laptop: number;
  desktop: number;
  printer: number;
  cctv: number;
}

function resolveImageUrl(path: string): string {
  // Allow absolute URLs (useful for seeded demo data using picsum)
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return container.storageProvider.getPublicUrl(GALLERY_BUCKET, path);
}

export default async function GalleryPage({ searchParams }: PageProps) {
  const all = await container.galleryRepository.findAllPublished();

  // Compute counts for filter pills
  const counts: CountsByDevice = {
    all: all.length,
    laptop: all.filter((i) => i.device_type === "laptop").length,
    desktop: all.filter((i) => i.device_type === "desktop").length,
    printer: all.filter((i) => i.device_type === "printer").length,
    cctv: all.filter((i) => i.device_type === "cctv").length,
  };

  // Apply device filter
  const deviceFilter = (searchParams.device ?? "all") as "all" | DeviceType;
  const filtered: GalleryItem[] =
    deviceFilter === "all" ? all : all.filter((i) => i.device_type === deviceFilter);

  // Sort: respect sort_order (ascending), then newest first as tiebreak
  const sorted = [...filtered].sort((a, b) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const isFiltered = deviceFilter !== "all";

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* HERO */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          Our work
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          Before &amp; after.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          Real repairs from real customers. Drag the slider to see what we walked into versus what
          we handed back. The work speaks for itself.
        </p>
      </div>

      {/* FILTERS */}
      {counts.all > 0 && (
        <div className="mt-10">
          <GalleryFilters counts={counts} />
        </div>
      )}

      {/* GRID OR EMPTY */}
      {sorted.length > 0 ? (
        <>
          <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
            {sorted.length === 1 ? "1 repair" : `${sorted.length} repairs`}
            {isFiltered ? " in this category" : " shown"}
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
        <EmptyState isFiltered={isFiltered} />
      )}
    </div>
  );
}
