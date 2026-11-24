import { OptionalSection } from "@/components/OptionalSection";
import { HomeHero, type HeroStock } from "./HomeHero";
import type { TableStock } from "@/components/public/table/DemoTable";
import type { Product } from "@/ports/types";
import { HomeAsk } from "./HomeAsk";
import { HomePartners } from "./HomePartners";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { HomeFeaturedProductsSkeleton } from "./HomeFeaturedProductsSkeleton";
import { HomeReviewsSkeleton } from "./HomeReviewsSkeleton";
import { container } from "@/infrastructure/container";
import { publicPrices } from "@/infrastructure/public-prices";
import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.home.title,
    description: t.meta.home.description,
    path: "/",
  });
}

export const dynamic = "force-dynamic";

const EMPTY = { count: 0, min: null, max: null };

/** How many are in stock and their overall price range, as a spec tag shows it. */
function summarize(all: Product[]): TableStock {
  // While prices are on request the tags show the count only.
  const products = all.map(publicPrices);
  const mins = products.map((p) => p.price_min).filter((v): v is number => v != null);
  const maxs = products
    .map((p) => p.price_max ?? p.price_min)
    .filter((v): v is number => v != null);
  return {
    count: products.length,
    min: mins.length ? Math.min(...mins) : null,
    max: maxs.length ? Math.max(...maxs) : null,
  };
}

/**
 * What's on the demo table's tags: how many of each category are in stock
 * and their overall price range. A failed lookup leaves the tags asking
 * the visitor to check with Rahul rather than breaking the page.
 */
async function getTableStock(): Promise<HeroStock> {
  const slugs = ["laptops", "cctv", "printers"] as const;
  try {
    const entries = await Promise.all(
      slugs.map(async (slug) => {
        const category = await container.categoryRepository.findBySlug(slug);
        if (!category) return [slug, EMPTY] as const;
        const products = await container.productRepository.find({
          category_id: category.id,
          is_active: true,
          in_stock: true,
        });
        return [slug, summarize(products)] as const;
      }),
    );
    return Object.fromEntries(entries) as HeroStock;
  } catch (err) {
    logger.warn("demo table stock unavailable", {
      err: err instanceof Error ? err.message : String(err),
    });
    return { laptops: EMPTY, cctv: EMPTY, printers: EMPTY };
  }
}

/**
 * In-stock count and price range per brand (keyed lower-case), for the
 * dealer tags. A failed lookup leaves every tag asking the visitor to check.
 */
async function getBrandStock(): Promise<Record<string, TableStock>> {
  try {
    // shortcut: one read of up to 1000 in-stock products; switch to count() and a
    // min/max query per brand if the shop ever stocks more than that.
    const products = await container.productRepository.find({
      is_active: true,
      in_stock: true,
      limit: 1000,
    });
    const byBrand = new Map<string, Product[]>();
    for (const p of products) {
      const key = p.brand?.trim().toLowerCase();
      if (key) byBrand.set(key, [...(byBrand.get(key) ?? []), p]);
    }
    return Object.fromEntries([...byBrand].map(([brand, list]) => [brand, summarize(list)]));
  } catch (err) {
    logger.warn("brand stock unavailable", {
      err: err instanceof Error ? err.message : String(err),
    });
    return {};
  }
}

export default async function HomePage() {
  const [stock, brandStock] = await Promise.all([getTableStock(), getBrandStock()]);
  return (
    <>
      <HomeHero stock={stock} />
      {/* DB-backed sections stream independently; a failure hides only that section. */}
      <OptionalSection name="featured products" loading={<HomeFeaturedProductsSkeleton />}>
        <HomeFeaturedProducts />
      </OptionalSection>
      <HomeAsk />
      <HomePartners stock={brandStock} />
      <OptionalSection name="reviews" loading={<HomeReviewsSkeleton />}>
        <HomeReviews />
      </OptionalSection>
      <HomeOwner />
      <HomeCTA />
    </>
  );
}
