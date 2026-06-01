import Link from "next/link";
import { Inbox, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  active: "leads" | "tickets";
  leadCount: number;
  ticketCount: number;
}

/**
 * URL-driven tab switcher. Styled like shadcn Tabs but each tab is a
 * <Link>, so navigation re-renders the server component with the new
 * tab's data. Shareable + back-button works.
 */
export function TabSwitcher({ active, leadCount, ticketCount }: Props) {
  return (
    <div
      role="tablist"
      className="inline-flex h-10 items-center justify-center rounded-md bg-gray-100 p-1"
    >
      <Link
        href="/admin/inbox?tab=leads"
        role="tab"
        aria-selected={active === "leads"}
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
          active === "leads"
            ? "bg-white text-gray-900 shadow"
            : "text-gray-600 hover:text-gray-900",
        )}
      >
        <Inbox className="h-4 w-4" />
        Leads
        <span className="ml-1 rounded-full bg-blue-100 px-1.5 text-xs text-blue-700">
          {leadCount}
        </span>
      </Link>
      <Link
        href="/admin/inbox?tab=tickets"
        role="tab"
        aria-selected={active === "tickets"}
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
          active === "tickets"
            ? "bg-white text-gray-900 shadow"
            : "text-gray-600 hover:text-gray-900",
        )}
      >
        <Wrench className="h-4 w-4" />
        Tickets
        <span className="ml-1 rounded-full bg-blue-100 px-1.5 text-xs text-blue-700">
          {ticketCount}
        </span>
      </Link>
    </div>
  );
}
