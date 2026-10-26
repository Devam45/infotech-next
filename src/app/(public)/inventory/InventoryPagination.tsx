import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";

interface Props {
  currentPage: number;
  totalPages: number;
  /** All current query params except 'page'. Used to preserve filters. */
  baseQuery: Record<string, string>;
}

function buildHref(baseQuery: Record<string, string>, page: number): string {
  const params = new URLSearchParams(baseQuery);
  if (page > 1) {
    params.set("page", String(page));
  } else {
    params.delete("page");
  }
  const qs = params.toString();
  return qs ? `/inventory?${qs}` : "/inventory";
}

/**
 * Render an array of page numbers + ellipses based on current position.
 * Pattern: always show first, last, current ±1, and use ... gaps elsewhere.
 *
 * Examples:
 *   currentPage 1 of 10: [1, 2, 3, ..., 10]
 *   currentPage 5 of 10: [1, ..., 4, 5, 6, ..., 10]
 *   currentPage 10 of 10: [1, ..., 8, 9, 10]
 */
function getPageItems(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: (number | "...")[] = [1];
  if (current > 3) items.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) items.push(i);
  if (current < total - 2) items.push("...");
  items.push(total);
  return items;
}

export async function InventoryPagination({ currentPage, totalPages, baseQuery }: Props) {
  if (totalPages <= 1) return null;
  const { t } = await getI18n();

  const items = getPageItems(currentPage, totalPages);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label={t.inventory.pagination}
      className="mt-12 flex items-center justify-center gap-1.5"
    >
      {/* Previous */}
      {hasPrev ? (
        <Link
          href={buildHref(baseQuery, currentPage - 1)}
          className="inline-flex h-10 items-center gap-1 rounded-full border border-line/70 bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {t.common.previous}
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-1 rounded-full border border-line/70 bg-paper px-4 text-sm font-medium text-ink-soft">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {t.common.previous}
        </span>
      )}

      {/* Page numbers */}
      <div className="hidden items-center gap-1.5 sm:flex">
        {items.map((item, idx) =>
          item === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-sm text-ink-soft">
              …
            </span>
          ) : item === currentPage ? (
            <span
              key={item}
              aria-current="page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-ink"
            >
              {item}
            </span>
          ) : (
            <Link
              key={item}
              href={buildHref(baseQuery, item)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-paper text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
            >
              {item}
            </Link>
          ),
        )}
      </div>

      {/* Mobile: just show "Page X of Y" */}
      <span className="text-sm text-ink-soft sm:hidden">
        {interpolate(t.common.pageOf, { page: currentPage, total: totalPages })}
      </span>

      {/* Next */}
      {hasNext ? (
        <Link
          href={buildHref(baseQuery, currentPage + 1)}
          className="inline-flex h-10 items-center gap-1 rounded-full border border-line/70 bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
        >
          {t.common.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-1 rounded-full border border-line/70 bg-paper px-4 text-sm font-medium text-ink-soft">
          {t.common.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
