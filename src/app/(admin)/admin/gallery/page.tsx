import Link from "next/link";
import { container } from "@/infrastructure/container";
import { Button } from "@/components/ui/button";
import { GalleryGrid } from "./GalleryGrid";

interface PageProps {
  searchParams: { saved?: string };
}

export default async function GalleryPage({ searchParams }: PageProps) {
  const items = await container.galleryService.list();
  const itemsWithUrls = items.map((item) => ({
    ...item,
    beforeUrl: container.galleryService.getUrl(item.before_image_path),
    afterUrl: container.galleryService.getUrl(item.after_image_path),
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Gallery</h1>
          <p className="text-sm text-gray-500">
            {items.length} {items.length === 1 ? "item" : "items"} — before/after photos of repair
            work.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/gallery/new">New gallery item</Link>
        </Button>
      </div>

      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          Gallery item created.
        </div>
      )}

      <GalleryGrid items={itemsWithUrls} />
    </div>
  );
}
