import type { MetadataRoute } from "next";
import { SITE_URL } from "@/infrastructure/seo";
import { container } from "@/infrastructure/container";

/**
 * Generates /sitemap.xml at request time.
 *
 * Static pages are hardcoded with their priority + change frequency.
 * Product detail pages are pulled live from the database so newly
 * added products are discoverable by Google without redeploying.
 *
 * Force-dynamic ensures the product list always reflects current DB
 * state (and avoids the CI-build placeholder Supabase failure pattern
 * we hit on the home page back in INF-057).
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  // Static public pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/inventory`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/gallery`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/faq`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  // Dynamic product pages — pulled from DB
  let productPages: MetadataRoute.Sitemap = [];
  try {
    const products = await container.productRepository.find({ is_active: true });
    productPages = products.map((product) => ({
      url: `${SITE_URL}/inventory/${product.id}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  } catch {
    // If the DB is unreachable (e.g. build time with placeholder creds),
    // ship the sitemap with just the static pages rather than failing
    // the build entirely.
    productPages = [];
  }

  return [...staticPages, ...productPages];
}
