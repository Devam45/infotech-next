/**
 * Loading skeleton for the public pages without their own (home, about,
 * contact): a tap on a link shows this at once instead of waiting on the
 * server with no sign anything happened.
 */

import { Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pt-14" aria-busy="true">
      <Skeleton className="h-11 w-4/5 max-w-xl sm:h-14" />
      <Skeleton className="mt-3 h-11 w-3/5 max-w-md sm:h-14" />
      <Skeleton className="mt-6 h-4 w-full max-w-lg" />
      <Skeleton className="mt-2 h-4 w-4/5 max-w-md" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-[16/11] w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
