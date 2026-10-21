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

export function NavLink({
  item,
  variant,
  onNavigate,
}: {
  item: NavItem;
  variant: "sidebar" | "bottom" | "sheet";
  onNavigate?: () => void;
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
          isActive ? "text-ink" : "text-muted-foreground hover:text-ink",
        )}
      >
        <span
          className={cn(
            "flex h-8 w-12 items-center justify-center transition-colors",
            isActive && "bg-ink text-paper",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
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
        "flex min-h-11 items-center gap-3 px-3 text-[15px] font-medium transition-colors",
        isActive ? "bg-ink text-paper" : "text-ink hover:bg-muted",
      )}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
