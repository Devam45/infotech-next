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

export function NavLink({ item, variant }: { item: NavItem; variant: "sidebar" | "bottom" }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const isActive =
    pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
  const Icon = ICONS[item.icon];
  const label = t.admin.nav[item.key];

  if (variant === "sidebar") {
    return (
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-gradient-to-r from-brand to-brand-light text-white shadow-md shadow-brand/20"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-w-[68px] flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors",
        isActive
          ? "text-brand dark:text-brand-light"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
          isActive && "bg-brand/10 dark:bg-brand-light/15",
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}
