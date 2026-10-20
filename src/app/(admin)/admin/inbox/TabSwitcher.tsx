import Link from "next/link";
import { Inbox, Wrench, type LucideIcon } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";

/** URL-driven tabs: shareable, and the back button works. */
export function TabSwitcher({
  active,
  leadCount,
  ticketCount,
}: {
  active: "leads" | "tickets";
  leadCount: number;
  ticketCount: number;
}) {
  const { t } = getI18n();
  const tabs: Array<{ key: "leads" | "tickets"; label: string; count: number; icon: LucideIcon }> =
    [
      { key: "leads", label: t.admin.inbox.leads, count: leadCount, icon: Inbox },
      { key: "tickets", label: t.admin.inbox.tickets, count: ticketCount, icon: Wrench },
    ];
  return (
    <div role="tablist" className="inline-flex items-center gap-1 rounded-xl bg-muted p-1">
      {tabs.map(({ key, label, count, icon: Icon }) => (
        <Link
          key={key}
          href={`/admin/inbox?tab=${key}`}
          role="tab"
          aria-selected={active === key}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            active === key
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
          <span className="rounded-full bg-brand/10 px-1.5 text-xs font-semibold text-brand dark:text-brand-light">
            {count}
          </span>
        </Link>
      ))}
    </div>
  );
}
