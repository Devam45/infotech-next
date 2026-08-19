/**
 * Loading skeleton for /inventory — INF-084.
 *
 * Next.js App Router renders this automatically while the async
 * InventoryPage Server Component is fetching. It wraps the segment
 * in a React Suspense boundary with this as the fallback.
 *
 * Shape mirrors the real page exactly:
 *   - Page header (eyebrow + title + description)
 *   - Filter bar skeleton
 *   - 8 product card skeletons in the same responsive grid
 */

import { Skeleton } from "@/components/ui/skeleton";

function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 shadow-sm dark:border-slate-700/60 dark:bg-slate-800/60">
      {/* Image area — 4:3 aspect */}
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      {/* Content */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="mt-auto pt-3">
          <Skeleton className="h-5 w-24" />
        </div>
      </div>
    </div>
  );
}

export default function InventoryLoading() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Page header */}
      <div className="mx-auto max-w-3xl text-center">
        <Skeleton className="mx-auto h-3 w-20" />
        <Skeleton className="mx-auto mt-3 h-10 w-72 sm:h-12 sm:w-96" />
        <Skeleton className="mx-auto mt-4 h-4 w-full max-w-md" />
        <Skeleton className="mx-auto mt-2 h-4 w-3/4 max-w-sm" />
      </div>

      {/* Filter bar */}
      <div className="mx-auto mt-10 max-w-4xl">
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-10 w-48 rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-10 w-24 rounded-xl" />
        </div>
      </div>

      {/* Results count line */}
      <Skeleton className="mt-8 h-4 w-32" />

      {/* Product grid — 8 cards, same breakpoints as the real grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
