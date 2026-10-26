import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";

interface Props {
  currentPage: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}

function buildHref(searchParams: Record<string, string | undefined>, page: number): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k !== "page" && v) params.set(k, v);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

export async function Pagination({ currentPage, totalPages, searchParams }: Props) {
  if (totalPages <= 1) return null;
  const { t } = await getI18n();

  const prevDisabled = currentPage <= 1;
  const nextDisabled = currentPage >= totalPages;

  return (
    <nav
      aria-label={t.admin.products.pagination}
      className="flex items-center justify-between border-t border-border pt-4"
    >
      <p className="text-sm text-muted-foreground">
        {interpolate(t.common.pageOf, { page: currentPage, total: totalPages })}
      </p>
      <div className="flex gap-2">
        {prevDisabled ? (
          <Button variant="outline" size="sm" disabled>
            {t.common.previous}
          </Button>
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link href={buildHref(searchParams, currentPage - 1)}>{t.common.previous}</Link>
          </Button>
        )}
        {nextDisabled ? (
          <Button variant="outline" size="sm" disabled>
            {t.common.next}
          </Button>
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link href={buildHref(searchParams, currentPage + 1)}>{t.common.next}</Link>
          </Button>
        )}
      </div>
    </nav>
  );
}
