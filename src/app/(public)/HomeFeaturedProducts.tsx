/** Today's picks, lettered on the shop's board; every line opens its product. */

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
  const products = featured.map((p) => toProductCardData(p, null));

  return (
    <section className="field-sky px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h2 className="painted-light font-display text-[clamp(2.4rem,1.4rem+3.8vw,4.75rem)]">
              {t.featured.title}
            </h2>
            <p className="mt-4 max-w-xl text-lg">{t.featured.subtitle}</p>
          </div>
          <Link href="/inventory" className="btn bg-warm text-[#3a0a1c]">
            {t.featured.viewAll}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
          <ul className="surface divide-y-4 divide-sheet px-5 text-ink shadow-[inset_0_0_0_7px_rgb(var(--c-paper)),inset_0_0_0_11px_rgb(var(--letter)),0_34px_40px_-24px_rgb(0_0_0/0.55)] sm:px-9 sm:py-3">
            {products.map((product) => {
              const title = productTitle(product.brand, product.name);
              return (
                <li key={product.id}>
                  <Link
                    href={`/inventory/${product.id}`}
                    className="group grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <span className="min-w-0">
                      <h3 className="brushed font-display text-[clamp(1.6rem,1.1rem+1.6vw,2.4rem)] text-aqua decoration-4 underline-offset-8 group-hover:underline">
                        {title}
                      </h3>
                      <span className="mt-1.5 block">
                        {product.keySpecs.map(([, value]) => value).join(", ")}
                      </span>
                    </span>
                    <span className="sm:text-right">
                      <span className="block font-bold">
                        {t.product.condition[product.condition]}
                      </span>
                      <span className="tabular block">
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

          <figure className="max-w-md lg:rotate-[1.4deg]">
            <Image
              src={SHOP_PHOTOS.shopBoard.src}
              width={SHOP_PHOTOS.shopBoard.width}
              height={SHOP_PHOTOS.shopBoard.height}
              alt={interpolate(t.photos.shopBoard, { shop: shop.shop_name })}
              sizes="(min-width: 1024px) 400px, 100vw"
              className="border-[10px] border-white shadow-lift"
            />
            <figcaption className="mt-3">{t.contact.boardBody}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
