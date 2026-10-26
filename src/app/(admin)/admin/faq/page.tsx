import Link from "next/link";
import { Plus } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import { AdminFaqList } from "./AdminFaqList";

export const dynamic = "force-dynamic";

export default async function FaqAdminPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const { t } = await getI18n();
  const f = t.admin.faq;
  const items = await container.faqRepository.findAll();
  const published = items.filter((i) => i.is_published).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{f.title}</h1>
          <p className="text-sm text-muted-foreground">
            {interpolate(f.count, { count: items.length, published })}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/faq/new">
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            {f.add}
          </Link>
        </Button>
      </div>
      {searchParams.saved === "1" && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {f.saved}
        </div>
      )}
      <AdminFaqList items={items} />
    </div>
  );
}
