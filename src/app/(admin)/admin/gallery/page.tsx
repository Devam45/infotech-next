import Link from "next/link";
import { Plus } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { GalleryGrid } from "./GalleryGrid";

export const dynamic = "force-dynamic";

export default async function GalleryAdminPage(props: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const g = t.admin.gallery;
  const items = await container.galleryService.list();
  const withUrls = items.map((item) => ({
    ...item,
    beforeUrl: container.galleryService.getUrl(item.before_image_path),
    afterUrl: container.galleryService.getUrl(item.after_image_path),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{g.title}</h1>
          <p className="text-sm text-muted-foreground">
            {interpolate(g.count, { count: items.length })}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/gallery/new">
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            {g.add}
          </Link>
        </Button>
      </div>
      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {g.created}
        </div>
      )}
      <GalleryGrid items={withUrls} />
    </div>
  );
}
