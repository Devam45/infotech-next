"use client";

/**
 * Public product card — used on the home page, inventory and related
 * products. Shows photo, brand, name, up to three key specs, the public
 * price label (ranges only, ADR-007) and stock state, plus an "Ask AI"
 * shortcut that opens the assistant about this product.
 */

import Image from "next/image";
import Link from "next/link";
import { Package, Sparkles } from "lucide-react";
import type { ProductCardData } from "./product-card-data";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { cn } from "@/lib/utils";
import { productTitle } from "@/lib/product-title";

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const { t, locale } = useI18n();
  const { openChat } = useChatController();
  const title = productTitle(product.brand, product.name);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/60 bg-white/80 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/60">
      <Link
        href={`/inventory/${product.id}`}
        className="absolute inset-0 z-10 rounded-3xl"
        aria-label={title}
      />
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-700/60 dark:to-slate-800/60">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={title}
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300 dark:text-slate-600">
            <Package className="h-14 w-14" aria-hidden="true" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isFeatured && (
            <span className="rounded-full bg-brand-accent px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
              {t.common.featured}
            </span>
          )}
          {product.condition === "refurbished" && (
            <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-md">
              {t.inventory.refurbished}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {product.brand && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {product.brand}
          </p>
        )}
        <h3 className="mt-1 line-clamp-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
          {product.name}
        </h3>
        {product.keySpecs.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1">
            {product.keySpecs.map(([k, v]) => (
              <li
                key={k}
                className="max-w-full truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700/60 dark:text-slate-300"
                title={`${k}: ${v}`}
              >
                {v}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="text-base font-bold text-brand dark:text-brand-light">
              {publicPriceLabel(product.priceMin, product.priceMax, locale, {
                onRequest: t.common.priceOnRequest,
                approx: t.common.approxPrice,
              })}
            </p>
            <p
              className={cn(
                "mt-0.5 text-xs font-medium",
                product.inStock
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400",
              )}
            >
              {product.inStock ? t.common.inStock : t.common.outOfStock}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openChat(interpolate(t.chat.askAboutProduct, { product: title }))}
            className="relative z-20 inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-accent/30 bg-brand-accent/5 px-2.5 py-1.5 text-[11px] font-semibold text-brand-accent transition-colors hover:bg-brand-accent hover:text-white"
            aria-label={`${t.common.askAi}: ${title}`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {t.common.askAi}
          </button>
        </div>
      </div>
    </article>
  );
}
