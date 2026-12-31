import type { Viewport } from "next";
import { OptionalSection } from "@/components/OptionalSection";
import { ShopWalk } from "@/components/public/walk/ShopWalk";
import { zonedNow } from "@/core/domain/opening-hours";
import { walkStops, type ShelfProduct } from "@/components/public/walk/walk-stops";
import { toProductCardData } from "@/components/public/product-card-data";
import type { Product } from "@/ports/types";
import { HomeAsk } from "./HomeAsk";
import { HomePartners } from "./HomePartners";
import { HomeFeaturedProducts } from "./HomeFeaturedProducts";
import { HomeRepairs } from "./HomeRepairs";
import { storyMachines } from "./repairs/RepairSections";
import { HomeReviews } from "./HomeReviews";
import { HomeOwner } from "./HomeOwner";
import { HomeCTA } from "./HomeCTA";
import { HomeFeaturedProductsSkeleton } from "./HomeFeaturedProductsSkeleton";
import { HomeReviewsSkeleton } from "./HomeReviewsSkeleton";
import { container } from "@/infrastructure/container";
import { getShopSettings } from "@/infrastructure/shop-settings";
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
/** The phone's own bar joins the evening header of this page. */
export const viewport: Viewport = { themeColor: "#0b1120" };

/** Only these categories stand in the 3D shop, so only their photos are looked up. */
const WALK_SLUGS = new Set(["laptops", "desktops", "printers", "cctv", "cameras", "nvr-dvr"]);

/**
 * Everything in stock with its category, featured first. A failed read
 * leaves the shop open with its repairs and services instead of breaking
 * the page.
 */
async function getShelf(): Promise<Array<{ slug: string; product: Product }>> {
  try {
    // shortcut: one read of up to 1000 in-stock products; switch to a read per
    // category and a count per brand if the shop ever stocks more than that.
    const [categories, products] = await Promise.all([
      container.categoryRepository.findAllActive(),
      container.productRepository.find({ is_active: true, in_stock: true, limit: 1000 }),
    ]);
    const slugs = new Map(categories.map((c) => [c.id, c.slug]));
    return products
      .map((product) => ({ slug: slugs.get(product.category_id ?? "") ?? "", product }))
      .sort((a, b) => Number(b.product.is_featured) - Number(a.product.is_featured));
  } catch (err) {
    logger.warn("shop shelf unavailable", {
      err: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

async function primaryImages(ids: string[]): Promise<Record<string, string>> {
  try {
    return await container.productImageService.primaryImageUrls(ids);
  } catch {
    return {};
  }
}

export default async function HomePage() {
  const [shelf, shop, { t }, machines] = await Promise.all([
    getShelf(),
    getShopSettings(),
    getI18n(),
    storyMachines(),
  ]);
  const images = await primaryImages(
    shelf
      .filter(({ slug }) => WALK_SLUGS.has(slug))
      .slice(0, 40)
      .map(({ product }) => product.id),
  );
  const forWalk: ShelfProduct[] = shelf.map(({ slug, product }) => ({
    slug,
    product: toProductCardData(product, images[product.id] ?? null, slug),
  }));
  const perBrand: Record<string, number> = {};
  for (const { product } of shelf) {
    const key = product.brand?.trim().toLowerCase();
    if (key) perBrand[key] = (perBrand[key] ?? 0) + 1;
  }

  return (
    <>
      <ShopWalk
        stops={walkStops(forWalk, t, { locality: shop.address_locality })}
        now={zonedNow(new Date(), shop.time_zone).minutes}
      />
      {/* DB-backed sections stream independently; a failure hides only that section. */}
      <OptionalSection name="featured products" loading={<HomeFeaturedProductsSkeleton />}>
        <HomeFeaturedProducts />
      </OptionalSection>
      <HomeRepairs machines={machines} />
      <HomeAsk />
      <HomePartners stock={perBrand} />
      <OptionalSection name="reviews" loading={<HomeReviewsSkeleton />}>
        <HomeReviews />
      </OptionalSection>
      <HomeOwner />
      <HomeCTA />
    </>
  );
}
