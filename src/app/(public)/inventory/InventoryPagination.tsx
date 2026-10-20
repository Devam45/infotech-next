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

export function InventoryPagination({ currentPage, totalPages, baseQuery }: Props) {
  if (totalPages <= 1) return null;
  const { t } = getI18n();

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
          className="inline-flex h-10 items-center gap-1 rounded-full border border-slate-200/60 bg-white/80 px-4 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-colors hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {t.common.previous}
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-1 rounded-full border border-slate-200/40 bg-white/40 px-4 text-sm font-medium text-slate-400 backdrop-blur-md dark:border-slate-700/40 dark:bg-slate-800/40 dark:text-slate-600">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {t.common.previous}
        </span>
      )}

      {/* Page numbers */}
      <div className="hidden items-center gap-1.5 sm:flex">
        {items.map((item, idx) =>
          item === "..." ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-sm text-slate-400 dark:text-slate-500"
            >
              …
            </span>
          ) : item === currentPage ? (
            <span
              key={item}
              aria-current="page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white shadow-md dark:bg-brand-light dark:text-slate-900"
            >
              {item}
            </span>
          ) : (
            <Link
              key={item}
              href={buildHref(baseQuery, item)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/60 bg-white/80 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-colors hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-200"
            >
              {item}
            </Link>
          ),
        )}
      </div>

      {/* Mobile: just show "Page X of Y" */}
      <span className="text-sm text-slate-600 dark:text-slate-400 sm:hidden">
        {interpolate(t.common.pageOf, { page: currentPage, total: totalPages })}
      </span>

      {/* Next */}
      {hasNext ? (
        <Link
          href={buildHref(baseQuery, currentPage + 1)}
          className="inline-flex h-10 items-center gap-1 rounded-full border border-slate-200/60 bg-white/80 px-4 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-colors hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-200"
        >
          {t.common.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-1 rounded-full border border-slate-200/40 bg-white/40 px-4 text-sm font-medium text-slate-400 backdrop-blur-md dark:border-slate-700/40 dark:bg-slate-800/40 dark:text-slate-600">
          {t.common.next}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
