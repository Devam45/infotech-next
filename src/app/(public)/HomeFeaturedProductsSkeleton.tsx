import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton fallback for <HomeFeaturedProducts />.
 * Matches the section's visual footprint so layout doesn't shift when
 * the real products stream in.
 */
export function HomeFeaturedProductsSkeleton() {
  return (
    <section className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-10 flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-56 sm:h-9 sm:w-72" />
          </div>
          <Skeleton className="hidden h-5 w-24 sm:block" />
        </div>

        {/* 4-card grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 dark:border-slate-700/60 dark:bg-slate-800/60"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="flex flex-col gap-2 p-4">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="mt-2 h-5 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
