import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Package } from "lucide-react";
import { container } from "@/infrastructure/container";
import type { Product } from "@/ports/types";

const MAX_CARDS = 4;
const MIN_FEATURED = 3;

interface ProductWithImage {
  product: Product;
  imageUrl: string | null;
}

async function getFeaturedProductsWithFallback(): Promise<ProductWithImage[]> {
  // 1. Try strictly featured first (purpose-built method on the port).
  const featured = await container.productRepository.findFeatured(MAX_CARDS);
  let selected: Product[] = featured;

  // 2. If we have fewer than the threshold, top up with newest active products.
  if (selected.length < MIN_FEATURED) {
    const newest = await container.productRepository.find({});
    const featuredIds = new Set(selected.map((p: Product) => p.id));
    const topUp = newest
      .filter((p: Product) => !featuredIds.has(p.id))
      .slice(0, MAX_CARDS - selected.length);
    selected = [...selected, ...topUp];
  }

  // 3. Fetch primary image for each in parallel.
  const withImages: ProductWithImage[] = await Promise.all(
    selected.map(async (product: Product) => {
      const images = await container.productImageRepository.findByProductId(product.id);
      const primary = images.find((img) => img.is_primary) ?? images[0] ?? null;
      const imageUrl = primary
        ? container.storageProvider.getPublicUrl("product-images", primary.storage_path)
        : null;
      return { product, imageUrl };
    }),
  );

  return withImages;
}

function formatPrice(p: Product): string {
  if (p.price_min === null && p.price_max === null) return "Contact for price";
  if (p.price_min === p.price_max) return `₹${p.price_min?.toLocaleString("en-IN")}`;
  return `₹${p.price_min?.toLocaleString("en-IN") ?? "?"} – ₹${p.price_max?.toLocaleString("en-IN") ?? "?"}`;
}

export async function HomeFeaturedProducts() {
  const products = await getFeaturedProductsWithFallback();

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="relative bg-gradient-to-b from-transparent via-white/40 to-transparent py-20 dark:via-slate-900/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
              Featured today
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Picks from the shop floor
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Hand-selected by us — laptops, desktops, and accessories worth your attention this
              week.
            </p>
          </div>
          <Link
            href="/inventory"
            className="group inline-flex items-center gap-1 text-sm font-medium text-brand-accent hover:text-brand-accent/80"
          >
            View all inventory
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map(({ product, imageUrl }, index) => (
            <Link
              key={product.id}
              href={`/inventory/${product.id}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/60"
            >
              {/* Image */}
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-700/40">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    priority={index === 0}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-300 dark:text-slate-600">
                    <Package className="h-16 w-16" />
                  </div>
                )}
                {product.is_featured && (
                  <span className="absolute left-3 top-3 rounded-full bg-brand-accent px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
                    Featured
                  </span>
                )}
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col p-4">
                {product.brand && (
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {product.brand}
                  </p>
                )}
                <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {product.name}
                </h3>
                <div className="mt-auto pt-3">
                  <p className="text-base font-bold text-brand dark:text-brand-light">
                    {formatPrice(product)}
                  </p>
                  {product.quantity === 0 && (
                    <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                      Currently out of stock
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
