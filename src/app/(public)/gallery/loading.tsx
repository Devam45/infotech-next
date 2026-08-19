/**
 * Loading skeleton for /gallery — INF-084.
 *
 * Shape mirrors the real gallery page:
 *   - Page header
 *   - Device type filter tabs
 *   - Grid of before/after image cards
 */

import { Skeleton } from "@/components/ui/skeleton";

function GalleryCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 dark:border-slate-700/60 dark:bg-slate-800/60">
      {/* Before/after image pair */}
      <div className="grid grid-cols-2">
        <Skeleton className="aspect-square rounded-none" />
        <Skeleton className="aspect-square rounded-none" />
      </div>
      {/* Card content */}
      <div className="space-y-2 p-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}

export default function GalleryLoading() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Page header */}
      <div className="mx-auto max-w-3xl text-center">
        <Skeleton className="mx-auto h-3 w-28" />
        <Skeleton className="mx-auto mt-3 h-10 w-64 sm:h-12 sm:w-80" />
        <Skeleton className="mx-auto mt-4 h-4 w-full max-w-md" />
        <Skeleton className="mx-auto mt-2 h-4 w-3/4 max-w-sm" />
      </div>

      {/* Filter tabs */}
      <div className="mt-10 flex flex-wrap justify-center gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>

      {/* Gallery grid */}
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <GalleryCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
