/**
 * Single source of truth for admin nav items, shared by the desktop sidebar
 * and the mobile bottom nav.
 *
 * Icons are stored as STRING NAMES, not imported component references.
 * The actual icon component is resolved inside NavLink (a Client Component).
 * Why: this data is read by Server Components that pass items into the
 * Client NavLink, and only plain JSON-serializable data may cross that
 * boundary. Function references (which is what a Lucide icon is) cannot.
 */

export type IconName =
  | "LayoutDashboard"
  | "Package"
  | "Inbox"
  | "MessageSquare"
  | "Images"
  | "Star"
  | "HelpCircle";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/products", label: "Products", icon: "Package" },
  { href: "/admin/inbox", label: "Inbox", icon: "Inbox" },
  { href: "/admin/transcripts", label: "Transcripts", icon: "MessageSquare" },
  { href: "/admin/gallery", label: "Gallery", icon: "Images" },
  { href: "/admin/reviews", label: "Reviews", icon: "Star" },
  { href: "/admin/faq", label: "FAQ", icon: "HelpCircle" },
];
