import { splitLocalePath } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

export interface PublicNavItem {
  href: string;
  /** Key into the `nav` section of the dictionary. */
  key: keyof Pick<
    Dictionary["nav"],
    "home" | "inventory" | "repairs" | "gallery" | "about" | "contact" | "faq"
  >;
}

export const PUBLIC_NAV: PublicNavItem[] = [
  { href: "/", key: "home" },
  { href: "/inventory", key: "inventory" },
  { href: "/repairs", key: "repairs" },
  { href: "/gallery", key: "gallery" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/faq", key: "faq" },
];

/** Active when on the page itself or any nested route (e.g. /inventory/123). */
export function isActivePath(pathname: string, href: string): boolean {
  const { path } = splitLocalePath(pathname);
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}
