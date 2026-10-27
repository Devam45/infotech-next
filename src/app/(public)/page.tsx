import { OptionalSection } from "@/components/OptionalSection";
import { HomeHero, type HeroStock } from "./HomeHero";
import { HomeAsk } from "./HomeAsk";
import { HomePartners } from "./HomePartners";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { HomeFeaturedProductsSkeleton } from "./HomeFeaturedProductsSkeleton";
import { HomeReviewsSkeleton } from "./HomeReviewsSkeleton";
import { container } from "@/infrastructure/container";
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
        const mins = products.map((p) => p.price_min).filter((v): v is number => v != null);
        const maxs = products
          .map((p) => p.price_max ?? p.price_min)
          .filter((v): v is number => v != null);
        return [
          slug,
          {
            count: products.length,
            min: mins.length ? Math.min(...mins) : null,
            max: maxs.length ? Math.max(...maxs) : null,
          },
        ] as const;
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

export default async function HomePage() {
  const stock = await getTableStock();
  return (
    <>
      <HomeHero stock={stock} />
      {/* DB-backed sections stream independently; a failure hides only that section. */}
      <OptionalSection name="featured products" loading={<HomeFeaturedProductsSkeleton />}>
        <HomeFeaturedProducts />
      </OptionalSection>
      <HomeAsk />
      <HomePartners />
      <OptionalSection name="reviews" loading={<HomeReviewsSkeleton />}>
        <HomeReviews />
      </OptionalSection>
      <HomeOwner />
      <HomeCTA />
    </>
  );
}
