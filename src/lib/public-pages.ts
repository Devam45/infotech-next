/**
 * The site's public pages: listed in the sitemap, and the only ones that also
 * have a Hindi and a Marathi address (/hi/…, /mr/…).
 */
export const PUBLIC_PAGES = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/inventory", changeFrequency: "daily", priority: 0.9 },
  { path: "/repairs", changeFrequency: "monthly", priority: 0.9 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/connect", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
] as const;

/** A public page or anything under it, e.g. /inventory/123. */
export function isPublicPath(path: string): boolean {
  return PUBLIC_PAGES.some(
    (p) => path === p.path || (p.path !== "/" && path.startsWith(`${p.path}/`)),
  );
}
