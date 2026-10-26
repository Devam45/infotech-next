import Link from "next/link";
import { Inbox, Wrench, type LucideIcon } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";

export type InboxTab = "leads" | "tickets";
export type InboxView = "open" | "closed";

export function inboxHref(p: { tab: InboxTab; view: InboxView; q?: string }): string {
  const params = new URLSearchParams({ tab: p.tab });
  if (p.view === "closed") params.set("view", "closed");
  if (p.q) params.set("q", p.q);
  return `/admin/inbox?${params}`;
}

const pill = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
    active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground",
  );

/** URL-driven tabs (leads/repairs, open/closed): shareable, and the back button works. */
export async function TabSwitcher({
  active,
  view,
  query,
  leadCount,
  ticketCount,
}: {
  active: InboxTab;
  view: InboxView;
  query: string;
  leadCount: number;
  ticketCount: number;
}) {
  const { t } = await getI18n();
  const ib = t.admin.inbox;
  const tabs: Array<{ key: InboxTab; label: string; count: number; icon: LucideIcon }> = [
    { key: "leads", label: ib.leads, count: leadCount, icon: Inbox },
    { key: "tickets", label: ib.tickets, count: ticketCount, icon: Wrench },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="tablist" className="inline-flex items-center gap-1 rounded-md bg-muted p-1">
        {tabs.map(({ key, label, count, icon: Icon }) => (
          <Link
            key={key}
            href={inboxHref({ tab: key, view, q: query })}
            role="tab"
            aria-selected={active === key}
            className={pill(active === key)}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
            <span className="rounded-full bg-brand/10 px-1.5 text-[13px] font-semibold text-brand">
              {count}
            </span>
          </Link>
        ))}
      </div>
      <div role="tablist" className="inline-flex items-center gap-1 rounded-md bg-muted p-1">
        {(["open", "closed"] as const).map((v) => (
          <Link
            key={v}
            href={inboxHref({ tab: active, view: v, q: query })}
            role="tab"
            aria-selected={view === v}
            className={pill(view === v)}
          >
            {ib[v]}
          </Link>
        ))}
      </div>
    </div>
  );
}
