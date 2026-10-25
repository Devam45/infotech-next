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

export type NavGroup = "daily" | "site" | "records";

/** Counts shown on nav items, e.g. new leads and repairs on Inbox. */
export type NavBadges = Partial<Record<NavKey, number>>;

export interface NavItem {
  href: string;
  key: NavKey;
  icon: IconName;
  group: NavGroup;
  /** Shown as a tab in the phone bottom bar; the rest live under "More". */
  primary?: boolean;
}

export const NAV_GROUPS: Array<{
  id: NavGroup;
  label: "groupDaily" | "groupSite" | "groupRecords";
}> = [
  { id: "daily", label: "groupDaily" },
  { id: "site", label: "groupSite" },
  { id: "records", label: "groupRecords" },
];

// Ordered by how often the owner needs them at the counter.
export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", key: "dashboard", icon: "LayoutDashboard", group: "daily", primary: true },
  { href: "/admin/inbox", key: "inbox", icon: "Inbox", group: "daily", primary: true },
  { href: "/admin/products", key: "products", icon: "Package", group: "daily", primary: true },
  {
    href: "/admin/transcripts",
    key: "transcripts",
    icon: "MessageSquare",
    group: "daily",
    primary: true,
  },
  { href: "/admin/copilot", key: "copilot", icon: "Sparkles", group: "daily" },
  { href: "/admin/reviews", key: "reviews", icon: "Star", group: "site" },
  { href: "/admin/gallery", key: "gallery", icon: "Images", group: "site" },
  { href: "/admin/faq", key: "faq", icon: "HelpCircle", group: "site" },
  { href: "/admin/insights", key: "insights", icon: "BarChart3", group: "records" },
  { href: "/admin/audit", key: "audit", icon: "History", group: "records" },
  { href: "/admin/privacy", key: "privacy", icon: "ShieldCheck", group: "records" },
  { href: "/admin/settings", key: "settings", icon: "Settings", group: "records" },
];
