"use client";

/**
 * A product as the shop's rate tag: the picture, the name, the key specs as
 * one readable line, and a perforated stub with notched edges carrying the
 * price range, stock and "Ask AI". The whole tag links to the product; the
 * Ask button sits above that link.
 *
 * Without a photo the picture area becomes a typographic plate (the brand
 * set large, "Photo on request") — never a stand-in product image.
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

/** Height of the price stub; the notches are cut at its top edge. */
const STUB_PX = 84;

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
      className={cn("ticket group relative flex h-full flex-col bg-paper", className)}
      style={{ ["--notch-at" as string]: `calc(100% - ${STUB_PX}px)`, ["--notch" as string]: "12px" }}
    >
      <Link href={`/inventory/${product.id}`} className="absolute inset-0 z-10" aria-label={title} />

      <div
        className={cn(
          "relative overflow-hidden bg-sheet",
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
          <div className="flex h-full flex-col items-start justify-end p-5">
            <span className="font-display text-[clamp(2.5rem,6vw,3.5rem)] font-extrabold uppercase leading-none text-ink/15">
              {product.brand ?? product.name.split(" ")[0]}
            </span>
            <span className="mt-2 text-[13px] font-medium text-ink-soft">
              {t.common.photoOnRequest}
            </span>
          </div>
        )}
      </div>

      <div className={cn("flex flex-col px-5 pb-4 pt-4", !stretch && "flex-1")}>
        {(product.brand || label) && (
          <p className="text-[13px] font-medium text-ink-soft">
            {[product.brand, label].filter(Boolean).join(" · ")}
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

      <div
        className="perforation mx-3 flex items-center justify-between gap-3 px-2"
        style={{ height: STUB_PX }}
      >
        <div className="min-w-0">
          <p className="tabular truncate font-display text-[22px] font-bold text-ink">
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
          className="relative z-20 inline-flex h-11 shrink-0 items-center gap-1.5 bg-sheet px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-brand hover:text-brand-ink"
          aria-label={`${t.common.askAi}: ${title}`}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t.common.askAi}
        </button>
      </div>
    </article>
  );
}
