import type { MetadataRoute } from "next";
import { SITE_URL } from "@/infrastructure/seo";

/**
 * Generates /robots.txt at build time via Next.js convention.
 *
 * Rules:
 * - All search engines can crawl everything public
 * - /admin/* and /login are blocked from indexing (sensitive owner area)
 * - /api/* is blocked (no value to crawlers, just adds load)
 * - Sitemap location is declared so crawlers find it
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/admin", "/login", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
