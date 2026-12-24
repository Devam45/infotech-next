import type { MetadataRoute } from "next";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { LOCALES, localePath } from "@/i18n/config";
import { SITE_URL, languageAlternates } from "@/infrastructure/seo";
import { container } from "@/infrastructure/container";
import { PUBLIC_PAGES } from "@/lib/public-pages";

/**
 * Generates /sitemap.xml at request time.
 *
 * Static pages come from PUBLIC_PAGES, plus one repair page per device type.
 * Every page is listed once per language, each naming the other two.
 * Product detail pages are pulled live from the database so newly
 * added products are discoverable by Google without redeploying.
 *
 * Force-dynamic ensures the product list always reflects current DB
 * state (and avoids the CI-build placeholder Supabase failure pattern
 * we hit on the home page back in INF-057).
 */
export const dynamic = "force-dynamic";

function inEveryLanguage(
  path: string,
  entry: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">,
): MetadataRoute.Sitemap {
  const alternates = { languages: languageAlternates(path) };
  return LOCALES.map((l) => ({ url: `${SITE_URL}${localePath(l, path)}`, ...entry, alternates }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const staticPages = [
    ...PUBLIC_PAGES,
    ...DeviceTypeSchema.options.map((device) => ({
      path: `/repairs/${device}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ].flatMap(({ path, ...page }) => inEveryLanguage(path, { ...page, lastModified }));

  // Dynamic product pages — pulled from DB
  let productPages: MetadataRoute.Sitemap = [];
  try {
    const products = await container.productRepository.find({ is_active: true });
    productPages = products.flatMap((product) =>
      inEveryLanguage(`/inventory/${product.id}`, {
        lastModified: product.updated_at ? new Date(product.updated_at) : lastModified,
        changeFrequency: "weekly",
        priority: 0.7,
      }),
    );
  } catch {
    // If the DB is unreachable (e.g. build time with placeholder creds),
    // ship the sitemap with just the static pages rather than failing
    // the build entirely.
    productPages = [];
  }

  return [...staticPages, ...productPages];
}
