"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Inbox,
  MessageSquare,
  Images,
  Star,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavItem, IconName } from "./nav-items";

/** Icon-name -> component lookup. Lives in the Client Component so that the
 *  function references never have to cross the Server -> Client boundary. */
const ICONS: Record<IconName, LucideIcon> = {
  LayoutDashboard,
  Package,
  Inbox,
  MessageSquare,
  Images,
  Star,
  HelpCircle,
};

interface Props {
  item: NavItem;
  variant: "sidebar" | "bottom";
}

export function NavLink({ item, variant }: Props) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));

  const Icon = ICONS[item.icon];

  if (variant === "sidebar") {
    return (
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-gray-100 text-gray-900"
            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-xs transition-colors",
        isActive ? "text-blue-600" : "text-gray-500 hover:text-gray-900",
      )}
    >
      <Icon className="h-5 w-5" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
