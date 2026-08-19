import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton fallback for <HomeReviews />.
 * 3 review cards matching the real grid's visual footprint.
 */
export function HomeReviewsSkeleton() {
  return (
    <section className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-10 space-y-2 text-center">
          <Skeleton className="mx-auto h-3 w-24" />
          <Skeleton className="mx-auto h-8 w-48 sm:h-9 sm:w-64" />
        </div>

        {/* 3-card grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/60 bg-white/80 p-5 dark:border-slate-700/60 dark:bg-slate-800/60"
            >
              {/* Star row */}
              <div className="mb-3 flex gap-1">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Skeleton key={j} className="h-4 w-4 rounded-sm" />
                ))}
              </div>
              {/* Review text lines */}
              <Skeleton className="mb-2 h-4 w-full" />
              <Skeleton className="mb-2 h-4 w-full" />
              <Skeleton className="mb-4 h-4 w-3/4" />
              {/* Reviewer */}
              <div className="flex items-center gap-3 border-t border-slate-100 pt-3 dark:border-slate-700/60">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
