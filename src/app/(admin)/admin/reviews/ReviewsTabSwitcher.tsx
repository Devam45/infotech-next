import Link from "next/link";
import { CheckCircle2, Clock, List } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";

export type ReviewsTab = "pending" | "approved" | "all";

export async function ReviewsTabSwitcher({
  active,
  pendingCount,
  approvedCount,
  totalCount,
}: {
  active: ReviewsTab;
  pendingCount: number;
  approvedCount: number;
  totalCount: number;
}) {
  const { t } = await getI18n();
  const tabs = [
    { value: "pending" as const, count: pendingCount, icon: Clock },
    { value: "approved" as const, count: approvedCount, icon: CheckCircle2 },
    { value: "all" as const, count: totalCount, icon: List },
  ];

  return (
    <div role="tablist" className="inline-flex items-center gap-1 rounded-md bg-muted p-1">
      {tabs.map(({ value, count, icon: Icon }) => (
        <Link
          key={value}
          href={`/admin/reviews?tab=${value}`}
          role="tab"
          aria-selected={active === value}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            active === value
              ? "bg-card text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {t.admin.reviews.tabs[value]}
          <span className="rounded-full bg-brand/10 px-1.5 text-[13px] font-semibold text-brand dark:text-brand">
            {count}
          </span>
        </Link>
      ))}
    </div>
  );
}
