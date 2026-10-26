/**
 * Loading skeleton for every admin page. Shown inside the admin layout
 * (sidebar and header stay put), so a click responds instantly while the
 * server loads the page.
 */

import { Skeleton } from "@/components/ui/skeleton";
import { getI18n } from "@/i18n/server";

export default async function AdminLoading() {
  const { t } = await getI18n();
  return (
    <div className="space-y-5" aria-busy="true">
      <span className="sr-only" role="status">
        {t.admin.common.loading}
      </span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-md" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-md" />
        ))}
      </div>
    </div>
  );
}
