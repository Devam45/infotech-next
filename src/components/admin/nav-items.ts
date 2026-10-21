/**
 * Admin nav items, shared by the desktop sidebar and the mobile bottom nav.
 *
 * Icons are string names resolved inside NavLink (a Client Component), so
 * only JSON-serializable data crosses the server/client boundary. Labels
 * are dictionary keys under admin.nav.
 */

export type IconName =
  | "LayoutDashboard"
  | "Package"
  | "Inbox"
  | "MessageSquare"
  | "Images"
  | "Star"
  | "HelpCircle"
  | "Settings"
  | "Sparkles"
  | "BarChart3"
  | "History"
  | "ShieldCheck";

export type NavKey =
  | "dashboard"
  | "products"
  | "inbox"
  | "transcripts"
  | "gallery"
  | "reviews"
  | "faq"
  | "settings"
  | "copilot"
  | "insights"
  | "audit"
  | "privacy";

export interface NavItem {
  href: string;
  key: NavKey;
  icon: IconName;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", key: "dashboard", icon: "LayoutDashboard" },
  { href: "/admin/copilot", key: "copilot", icon: "Sparkles" },
  { href: "/admin/products", key: "products", icon: "Package" },
  { href: "/admin/inbox", key: "inbox", icon: "Inbox" },
  { href: "/admin/transcripts", key: "transcripts", icon: "MessageSquare" },
  { href: "/admin/insights", key: "insights", icon: "BarChart3" },
  { href: "/admin/gallery", key: "gallery", icon: "Images" },
  { href: "/admin/reviews", key: "reviews", icon: "Star" },
  { href: "/admin/faq", key: "faq", icon: "HelpCircle" },
  { href: "/admin/audit", key: "audit", icon: "History" },
  { href: "/admin/privacy", key: "privacy", icon: "ShieldCheck" },
  { href: "/admin/settings", key: "settings", icon: "Settings" },
];
