import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import type { Product } from "@/ports/types";
import { ProductCard } from "@/components/public/ProductCard";
import { toProductCardData } from "@/components/public/product-card-data";

const MAX_CARDS = 4;
const MIN_FEATURED = 3;

async function getFeaturedProducts(): Promise<Product[]> {
  // Owner-curated featured items first, topped up with the newest listings.
  const featured = await container.productRepository.findFeatured(MAX_CARDS);
  if (featured.length >= MIN_FEATURED) return featured;
  const newest = await container.productRepository.find({ is_active: true });
  const seen = new Set(featured.map((p) => p.id));
  return [...featured, ...newest.filter((p) => !seen.has(p.id))].slice(0, MAX_CARDS);
}

export async function HomeFeaturedProducts() {
  const products = await getFeaturedProducts();
  if (products.length === 0) return null;
  const { t } = getI18n();
  const imageUrls = await container.productImageService.primaryImageUrls(products.map((p) => p.id));

  return (
    <section className="relative bg-gradient-to-b from-transparent via-white/40 to-transparent py-20 dark:via-slate-900/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
              {t.featured.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {t.featured.title}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {t.featured.subtitle}
            </p>
          </div>
          <Link
            href="/inventory"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:text-brand-accent/80"
          >
            {t.featured.viewAll}
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={toProductCardData(product, imageUrls[product.id] ?? null)}
              priority={index === 0}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
