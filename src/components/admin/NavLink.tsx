"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  HelpCircle,
  History,
  Images,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { IconName, NavItem } from "./nav-items";

/** Icon lookup lives in the Client Component so component references never
 *  cross the Server -> Client boundary. */
const ICONS: Record<IconName, LucideIcon> = {
  LayoutDashboard,
  Package,
  Inbox,
  MessageSquare,
  Images,
  Star,
  HelpCircle,
  Settings,
  Sparkles,
  BarChart3,
  History,
  ShieldCheck,
};

/** Whether a nav item is the current page (sections match their sub-pages). */
export function isActiveItem(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/admin" && pathname.startsWith(href + "/"));
}

function Badge({ count, className }: { count: number; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[12px] font-bold leading-5 text-white dark:text-coal",
        className,
      )}
    >
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{interpolate(t.admin.nav.newCount, { count })}</span>
    </span>
  );
}

export function NavLink({
  item,
  variant,
  onNavigate,
  badge = 0,
}: {
  item: NavItem;
  variant: "sidebar" | "bottom" | "sheet";
  onNavigate?: () => void;
  /** New items waiting in this section; hidden at zero. */
  badge?: number;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const isActive = isActiveItem(pathname, item.href);
  const Icon = ICONS[item.icon];
  const label = t.admin.nav[item.key];

  if (variant === "bottom") {
    return (
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold transition-colors",
          isActive ? "text-brand" : "text-muted-foreground hover:text-ink",
        )}
      >
        <span
          className={cn(
            "relative flex h-8 w-14 items-center justify-center rounded-full transition-colors",
            isActive && "bg-brand/15 text-brand",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
          {badge > 0 && <Badge count={badge} className="absolute -top-1 right-1.5" />}
        </span>
        <span className="max-w-full truncate px-1">{label}</span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
        isActive ? "bg-brand text-brand-ink shadow-glow" : "text-ink hover:bg-muted",
      )}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span className="flex-1">{label}</span>
      {badge > 0 && <Badge count={badge} />}
    </Link>
  );
}
