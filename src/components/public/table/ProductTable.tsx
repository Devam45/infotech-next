"use client";

/**
 * A further stretch of the demo table: each featured product stands on it
 * as a switched-on unit, its real photo on the screen (or its brand on the
 * wallpaper when there is none), with a spec tag below carrying the price,
 * stock and "Ask AI". Wide screens show the stretch whole and
 * light the unit you point at; phones swipe it.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import type { ProductCardData } from "@/components/public/product-card-data";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { productTitle } from "@/lib/product-title";
import { cn } from "@/lib/utils";
import { DemoLaptop, type Hue } from "./DemoLaptop";

const HUES: Hue[] = ["coral", "violet", "mint", "sunset"];

export function ProductTable({ products }: { products: ProductCardData[] }) {
  const { t, locale } = useI18n();
  const { openChat } = useChatController();
  const track = useRef<HTMLDivElement>(null);
  const unitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [focus, setFocus] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);

  // Phones: the unit in the middle of the swipe row is in focus. Wide
  // screens show the whole row, so the first stays lit until one is pointed at.
  useEffect(() => {
    const row = track.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (!row || row.scrollWidth <= row.clientWidth) return;
        for (const e of entries) {
          if (e.isIntersecting) setFocus(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: row, threshold: 0.6 },
    );
    unitRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative mt-12">
      <div aria-hidden="true" className="table-top absolute inset-x-0 bottom-0 h-[52%]" />
      <div
        ref={track}
        className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto px-[11vw] pb-16 pt-4 [perspective:1800px] [scrollbar-width:none] sm:px-[24vw] lg:grid lg:grid-cols-4 lg:gap-[2.5vw] lg:overflow-visible lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]"
      >
        {products.map((product, i) => {
          const title = productTitle(product.brand, product.name);
          // Wide screens: the pointed unit lights; phones: the centred one.
          const awake = pointed === null ? focus === i : pointed === i;
          return (
            <div
              key={product.id}
              ref={(el) => {
                unitRefs.current[i] = el;
              }}
              data-index={i}
              onPointerEnter={(e) => e.pointerType !== "touch" && setPointed(i)}
              onPointerLeave={() => setPointed(null)}
              className="relative w-[78vw] shrink-0 snap-center sm:w-[52vw] lg:w-auto"
            >
              <Link href={`/inventory/${product.id}`} className="block" aria-label={title}>
                <DemoLaptop hue={HUES[i % HUES.length]!} awake={awake} sticker={product.brand ?? undefined}>
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 78vw, 22vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col justify-end">
                      <span className="line-clamp-2 font-display text-[clamp(1.25rem,11cqw,2.6rem)] font-extrabold uppercase leading-none">
                        {product.brand ?? product.name.split(" ")[0]}
                      </span>
                      <span className="mt-1 text-[clamp(0.7rem,4.4cqw,0.9rem)] font-medium text-white/90">
                        {t.common.photoOnRequest}
                      </span>
                    </div>
                  )}
                </DemoLaptop>
              </Link>

              {/* The spec tag. */}
              <div className="relative mt-4">
                <div className="surface relative w-[min(17rem,88%)] rounded-xl px-4 pb-3 pt-4 text-left">
                  <span aria-hidden="true" className="tabular absolute right-3 top-2.5 text-[13px] font-semibold text-ink-soft">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Link
                    href={`/inventory/${product.id}`}
                    className="mt-0.5 block pr-6 font-display text-lg font-bold leading-tight text-ink hover:text-brand"
                  >
                    {product.name}
                  </Link>
                  {product.keySpecs.length > 0 && (
                    <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-ink-soft">
                      {product.keySpecs.map(([, v]) => v).join(" · ")}
                    </p>
                  )}
                  <p className="tabular mt-2 whitespace-nowrap font-display text-lg font-extrabold text-ink">
                    {publicPriceLabel(product.priceMin, product.priceMax, locale, {
                      onRequest: t.common.priceOnRequest,
                      approx: t.common.approxPrice,
                    })}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-[13px] font-semibold",
                        product.inStock ? "text-ok" : "text-danger",
                      )}
                    >
                      {product.inStock ? t.common.inStock : t.common.outOfStock}
                    </span>
                    <button
                      type="button"
                      onClick={() => openChat(interpolate(t.chat.askAboutProduct, { product: title }))}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand/10 px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-ink"
                      aria-label={`${t.common.askAi}: ${title}`}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      {t.common.askAi}
                    </button>
                  </div>
                  <Link
                    href={`/inventory/${product.id}`}
                    tabIndex={-1}
                    className="mt-1 inline-flex min-h-9 items-center gap-0.5 text-[15px] font-semibold text-brand hover:underline"
                  >
                    {t.table.open}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
