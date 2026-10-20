import type { Dictionary } from "@/i18n/dictionaries";

export interface PublicNavItem {
  href: string;
  /** Key into the `nav` section of the dictionary. */
  key: keyof Pick<Dictionary["nav"], "home" | "inventory" | "gallery" | "about" | "contact" | "faq">;
}

export const PUBLIC_NAV: PublicNavItem[] = [
  { href: "/", key: "home" },
  { href: "/inventory", key: "inventory" },
  { href: "/gallery", key: "gallery" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/faq", key: "faq" },
];

/** Active when on the page itself or any nested route (e.g. /inventory/123). */
export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
