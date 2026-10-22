"use client";

/**
 * A product card: the picture in a rounded frame with its label chip, the
 * name, the key specs as one readable line, then price, stock and "Ask AI".
 * The whole card links to the product and lifts on hover; the Ask button
 * sits above that link.
 *
 * Without a photo the frame becomes a typographic plate (the brand set
 * large on a soft tint, "Photo on request") — never a stand-in image.
 */

import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { ProductCardData } from "./product-card-data";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { cn } from "@/lib/utils";
import { productTitle } from "@/lib/product-title";

export function ProductCard({
  product,
  priority = false,
  stretch = false,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  /** Let the picture take the card's spare height (e.g. beside the hero). */
  stretch?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const { openChat } = useChatController();
  const title = productTitle(product.brand, product.name);
  const label = product.isFeatured
    ? t.common.featured
    : product.condition === "refurbished"
      ? t.inventory.refurbished
      : null;

  return (
    <article
      className={cn(
        "surface group relative flex h-full flex-col rounded-3xl p-2 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      <Link href={`/inventory/${product.id}`} className="absolute inset-0 z-10" aria-label={title} />

      <div
        className={cn(
          "relative overflow-hidden rounded-2xl bg-sheet",
          stretch ? "aspect-[4/3] flex-1 lg:aspect-auto lg:min-h-[16rem]" : "aspect-[4/3]",
        )}
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={title}
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="aurora flex h-full flex-col items-start justify-end p-5">
            <span className="font-display text-[clamp(2.5rem,6vw,3.5rem)] font-extrabold uppercase leading-none text-brand/25">
              {product.brand ?? product.name.split(" ")[0]}
            </span>
            <span className="mt-2 text-[13px] font-medium text-ink-soft">
              {t.common.photoOnRequest}
            </span>
          </div>
        )}
        {label && (
          <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-[13px] font-semibold text-ink">
            {label}
          </span>
        )}
      </div>

      <div className={cn("flex flex-col px-3 pb-3 pt-4", !stretch && "flex-1")}>
        {product.brand && (
          <p className="text-[13px] font-semibold uppercase tracking-wide text-brand">
            {product.brand}
          </p>
        )}
        <h3 className="mt-0.5 line-clamp-2 font-display text-xl font-bold text-ink transition-colors group-hover:text-brand">
          {product.name}
        </h3>
        {product.keySpecs.length > 0 && (
          <p className="mt-2 line-clamp-2 text-[15px] leading-snug text-ink-soft">
            {product.keySpecs.map(([, v]) => v).join(" · ")}
          </p>
        )}
      </div>

      <div className="mx-1 flex items-center justify-between gap-3 border-t border-line/70 px-2 pb-2 pt-3">
        <div className="min-w-0">
          <p className="tabular truncate font-display text-xl font-extrabold text-ink">
            {publicPriceLabel(product.priceMin, product.priceMax, locale, {
              onRequest: t.common.priceOnRequest,
              approx: t.common.approxPrice,
            })}
          </p>
          <p
            className={cn(
              "flex items-center gap-1.5 text-[13px] font-medium",
              product.inStock ? "text-ok" : "text-danger",
            )}
          >
            <span
              aria-hidden="true"
              className={cn("h-1.5 w-1.5 rounded-full", product.inStock ? "bg-ok" : "bg-danger")}
            />
            {product.inStock ? t.common.inStock : t.common.outOfStock}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openChat(interpolate(t.chat.askAboutProduct, { product: title }))}
          className="relative z-20 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-brand/10 px-3.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-ink"
          aria-label={`${t.common.askAi}: ${title}`}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t.common.askAi}
        </button>
      </div>
    </article>
  );
}
