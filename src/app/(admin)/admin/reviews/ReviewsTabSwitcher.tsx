import Link from "next/link";
import { Clock, CheckCircle2, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReviewsTab = "pending" | "approved" | "all";

interface Props {
  active: ReviewsTab;
  pendingCount: number;
  approvedCount: number;
  totalCount: number;
}

export function ReviewsTabSwitcher({ active, pendingCount, approvedCount, totalCount }: Props) {
  const tabs: { value: ReviewsTab; label: string; count: number; icon: typeof Clock }[] = [
    { value: "pending", label: "Pending", count: pendingCount, icon: Clock },
    { value: "approved", label: "Approved", count: approvedCount, icon: CheckCircle2 },
    { value: "all", label: "All", count: totalCount, icon: List },
  ];

  return (
    <div
      role="tablist"
      className="inline-flex h-10 items-center justify-center rounded-md bg-gray-100 p-1"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.value}
            href={`/admin/reviews?tab=${tab.value}`}
            role="tab"
            aria-selected={active === tab.value}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active === tab.value
                ? "bg-white text-gray-900 shadow"
                : "text-gray-600 hover:text-gray-900",
            )}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
            <span className="ml-1 rounded-full bg-blue-100 px-1.5 text-xs text-blue-700">
              {tab.count}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
