"use client";

/**
 * A product card: photo, name, the key specs as one line, then condition,
 * stock, price and "Ask AI". The whole card links to the product; the Ask
 * button sits above that link.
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
import { PhotoPlate } from "@/components/public/PhotoPlate";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const { openChat } = useChatController();
  const title = productTitle(product.brand, product.name);
  const brand = product.brand ?? product.name.split(" ")[0] ?? product.name;

  return (
    <article
      className={cn("surface group relative flex h-full flex-col overflow-hidden", className)}
    >
      <Link
        href={`/inventory/${product.id}`}
        className="absolute inset-0 z-10 rounded-[inherit]"
        aria-label={title}
      />

      <div
        className={cn(
          "relative overflow-hidden bg-sheet sm:aspect-[4/3]",
          product.imageUrl ? "aspect-[4/3]" : "aspect-[5/2]",
        )}
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={title}
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <PhotoPlate brand={brand} label={t.common.photoOnRequest} />
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl decoration-[3px] underline-offset-[6px] group-hover:underline">
          <span data-t>{product.name}</span>
        </h3>
        {product.keySpecs.length > 0 && (
          <p className="mt-2 line-clamp-2 leading-snug text-ink-soft">
            <span data-t>{product.keySpecs.map(([, v]) => v).join(", ")}</span>
          </p>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div className="min-w-0 leading-snug">
            <p className="tabular font-bold">
              <span data-t>
                {publicPriceLabel(product.priceMin, product.priceMax, locale, {
                  onRequest: t.common.priceOnRequest,
                  approx: t.common.approxPrice,
                })}
              </span>
            </p>
            <p className="text-[15px]">
              {t.product.condition[product.condition]},{" "}
              <span className={cn("font-bold", product.inStock ? "text-ok" : "text-danger")}>
                {product.inStock ? t.common.inStock : t.common.outOfStock}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => openChat(interpolate(t.chat.askAboutProduct, { product: title }))}
            className="btn btn-line relative z-20 min-h-11 shrink-0 px-4 text-[15px]"
            aria-label={`${t.common.askAi}: ${title}`}
          >
            <Sparkles aria-hidden="true" />
            {t.common.askAi}
          </button>
        </div>
      </div>
    </article>
  );
}
