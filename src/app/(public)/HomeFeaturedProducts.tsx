/** Featured stock: up to four products, those with real photos first. */

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import type { Product } from "@/ports/types";
import { ProductCard } from "@/components/public/ProductCard";
import { toProductCardData } from "@/components/public/product-card-data";

const MAX_CARDS = 4;
const MIN_FEATURED = 3;

export async function getFeaturedProducts(): Promise<Product[]> {
  const featured = await container.productRepository.findFeatured(MAX_CARDS);
  if (featured.length >= MIN_FEATURED) return featured;
  const newest = await container.productRepository.find({ is_active: true });
  const seen = new Set(featured.map((p) => p.id));
  return [...featured, ...newest.filter((p) => !seen.has(p.id))].slice(0, MAX_CARDS);
}

export async function HomeFeaturedProducts() {
  const featured = await getFeaturedProducts();
  if (featured.length === 0) return null;
  const imageUrls = await container.productImageService.primaryImageUrls(featured.map((p) => p.id));
  const products = [...featured].sort(
    (a, b) => Number(!imageUrls[a.id]) - Number(!imageUrls[b.id]),
  );
  const { t } = getI18n();

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2 className="rise font-display text-[clamp(2.25rem,1.6rem+2.6vw,4rem)] font-bold text-ink lg:col-span-7">
          {t.featured.title}
        </h2>
        <div className="rise lg:col-span-5">
          <p className="text-lg text-ink-soft">{t.featured.subtitle}</p>
          <Link
            href="/inventory"
            className="group mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink hover:text-brand"
          >
            {t.featured.viewAll}
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            className="rise"
            product={toProductCardData(product, imageUrls[product.id] ?? null)}
          />
        ))}
      </div>
    </section>
  );
}
