/**
 * Loading skeleton for /faq — INF-084.
 *
 * Shape mirrors the real FAQ page:
 *   - Page header
 *   - Stack of question/answer accordion items
 */

import { Skeleton } from "@/components/ui/skeleton";

function FaqItemSkeleton({ wide }: { wide?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200/60 bg-white/80 p-5 dark:border-slate-700/60 dark:bg-slate-800/60">
      <div className="flex items-center justify-between">
        <Skeleton className={`h-5 ${wide ? "w-3/4" : "w-2/3"}`} />
        <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
      </div>
    </div>
  );
}

export default function FaqLoading() {
  return (
    <div className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      {/* Page header */}
      <div className="mb-10 text-center">
        <Skeleton className="mx-auto h-3 w-24" />
        <Skeleton className="mx-auto mt-3 h-9 w-64 sm:h-11 sm:w-72" />
        <Skeleton className="mx-auto mt-4 h-4 w-full max-w-sm" />
        <Skeleton className="mx-auto mt-2 h-4 w-4/5 max-w-xs" />
      </div>

      {/* FAQ list */}
      <div className="space-y-3">
        <FaqItemSkeleton />
        <FaqItemSkeleton wide />
        <FaqItemSkeleton />
        <FaqItemSkeleton wide />
        <FaqItemSkeleton />
        <FaqItemSkeleton />
        <FaqItemSkeleton wide />
        <FaqItemSkeleton />
      </div>
    </div>
  );
}
