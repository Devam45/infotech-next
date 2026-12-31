/** Today's picks, on one card; every line opens its product. */

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import type { Product } from "@/ports/types";
import { productTitle } from "@/lib/product-title";
import { SHOP_PHOTOS } from "@/lib/photos";
import { toProductCardData } from "@/components/public/product-card-data";
import { ProductPicture } from "@/components/public/ProductPicture";

const MAX_LINES = 4;
const MIN_FEATURED = 3;

export async function getFeaturedProducts(): Promise<Product[]> {
  const featured = await container.productRepository.findFeatured(MAX_LINES);
  if (featured.length >= MIN_FEATURED) return featured;
  const newest = await container.productRepository.find({ is_active: true });
  const seen = new Set(featured.map((p) => p.id));
  return [...featured, ...newest.filter((p) => !seen.has(p.id))].slice(0, MAX_LINES);
}

export async function HomeFeaturedProducts() {
  const [featured, { t, locale }, shop] = await Promise.all([
    getFeaturedProducts(),
    getI18n(),
    getShopSettings(),
  ]);
  if (featured.length === 0) return null;
  const [images, categories] = await Promise.all([
    container.productImageService
      .primaryImageUrls(featured.map((p) => p.id))
      .catch((): Record<string, string> => ({})),
    container.categoryRepository.findAllActive(),
  ]);
  const slugs = new Map(categories.map((c) => [c.id, c.slug]));
  const products = featured.map((p) =>
    toProductCardData(p, images[p.id] ?? null, slugs.get(p.category_id ?? "")),
  );

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h2 className="t-section font-display">{t.featured.title}</h2>
            <p className="mt-4 max-w-xl text-lg text-ink-soft">{t.featured.subtitle}</p>
          </div>
          <Link href="/inventory" className="btn btn-line">
            {t.featured.viewAll}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
          <ul className="surface divide-y divide-line px-5 sm:px-8 sm:py-2">
            {products.map((product) => {
              const title = productTitle(product.brand, product.name);
              return (
                <li key={product.id}>
                  <Link
                    href={`/inventory/${product.id}`}
                    className="group grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-5 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-7"
                  >
                    <span className="row-span-2 self-start sm:row-span-1">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-mist">
                        <ProductPicture
                          photo={product.imageUrl}
                          sample={product.sampleUrl}
                          labelled={false}
                          title=""
                          brand={product.brand ?? product.name}
                          sizes="176px"
                          plateClassName="p-3 [&>span:first-child]:text-xl [&>span:last-child]:text-[13px]"
                        />
                      </span>
                      {!product.imageUrl && product.sampleUrl && (
                        <span className="mt-1 block text-[13px] text-ink-soft">
                          {t.common.samplePicture}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <h3 className="t-item font-display decoration-1 underline-offset-[6px] group-hover:underline">
                        {title}
                      </h3>
                      <span className="mt-1 block text-ink-soft">
                        {product.keySpecs.map(([, value]) => value).join(", ")}
                      </span>
                    </span>
                    <span className="sm:text-right">
                      <span className="block font-bold">
                        {t.product.condition[product.condition]}
                      </span>
                      <span className="tabular block text-ink-soft">
                        {publicPriceLabel(product.priceMin, product.priceMax, locale, {
                          onRequest: t.common.priceOnRequest,
                          approx: t.common.approxPrice,
                        })}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <figure className="max-w-md">
            <Image
              src={SHOP_PHOTOS.shopBoard.src}
              width={SHOP_PHOTOS.shopBoard.width}
              height={SHOP_PHOTOS.shopBoard.height}
              alt={interpolate(t.photos.shopBoard, { shop: shop.shop_name })}
              sizes="(min-width: 1024px) 400px, 100vw"
              className="rounded-2xl"
            />
            <figcaption className="mt-3 text-ink-soft">{t.contact.boardBody}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
