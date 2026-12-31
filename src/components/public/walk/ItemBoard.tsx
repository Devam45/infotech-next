"use client";

/** One thing from the shop, opened: what it is, and everything you can do about it. */

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronLeft, MessageCircle, Phone, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { ProductPicture } from "@/components/public/ProductPicture";
import { telUrl, whatsappUrl } from "@/lib/shop";
import type { WalkItem } from "./walk-stops";

export function ItemBoard({
  item,
  position,
  total,
  stopName,
  onBack,
  onStep,
}: {
  item: WalkItem;
  position: number;
  total: number;
  stopName: string;
  onBack: () => void;
  onStep: (by: 1 | -1) => void;
}) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const heading = useRef<HTMLHeadingElement>(null);
  const { product } = item;

  // Say the new thing to a screen reader, and keep Escape and the arrows working here.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [item.id]);

  return (
    // Little room under the picture on a phone: the buttons come before photo and specs.
    <div data-testid="walk-item" className="narrow:flex narrow:flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-1">
        <button type="button" onClick={onBack} className="link -ml-1 text-lamp">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          {interpolate(t.walk.backTo, { stop: stopName })}
        </button>
        {total > 1 && (
          <div className="-mr-2.5 flex items-center">
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label={t.common.previous}
              className="knob hover:bg-sheet"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="tabular whitespace-nowrap text-[15px]">
              {interpolate(t.walk.position, { n: position + 1, total })}
            </span>
            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label={t.common.next}
              className="knob hover:bg-sheet"
            >
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <h3
        ref={heading}
        tabIndex={-1}
        className="mt-3 font-display text-[clamp(1.375rem,1.2rem+0.9vw,2rem)] outline-none"
      >
        {item.name}
      </h3>

      {product ? (
        <>
          {/* Side by side, so the buttons stay in view on a low screen. */}
          <div className="mt-4 flex items-center gap-4 narrow:contents">
            {(product.imageUrl || product.sampleUrl) && (
              <div className="relative aspect-[4/3] w-1/2 shrink-0 overflow-hidden rounded-xl bg-sheet narrow:order-1 narrow:mt-4 narrow:w-full">
                <ProductPicture
                  photo={product.imageUrl}
                  sample={product.sampleUrl}
                  title={item.name}
                  brand={product.brand ?? item.name}
                  sizes="(min-width: 768px) 240px, 100vw"
                />
              </div>
            )}
            <p className="flex flex-col gap-1 font-bold narrow:mt-3 narrow:flex-row narrow:flex-wrap narrow:gap-x-4">
              <span>{t.product.condition[product.condition]}</span>
              <span className={product.inStock ? "text-ok" : "text-danger"}>
                {product.inStock ? t.common.inStock : t.common.outOfStock}
              </span>
              <span>
                {publicPriceLabel(product.priceMin, product.priceMax, locale, {
                  onRequest: t.common.priceOnRequest,
                  approx: t.common.approxPrice,
                })}
              </span>
            </p>
          </div>
          {product.keySpecs.length > 0 && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 narrow:order-1">
              {product.keySpecs.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-ink-soft">{key}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      ) : (
        <p className="mt-3 max-w-[44ch] text-[1.0625rem]">{item.body}</p>
      )}

      <Link href={item.href} className="btn btn-main mt-5 w-full">
        {item.action}
        <ArrowRight aria-hidden="true" />
      </Link>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <a
          href={whatsappUrl(shop.phone_mobile, item.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-wa min-h-12 flex-wrap gap-x-2 gap-y-0 px-2 text-[15px]"
        >
          <MessageCircle aria-hidden="true" />
          {t.common.whatsapp}
        </a>
        <a
          href={telUrl(shop.phone_mobile)}
          className="btn btn-line min-h-12 flex-wrap gap-x-2 gap-y-0 px-2 text-[15px]"
        >
          <Phone aria-hidden="true" />
          {t.fab.call}
        </a>
        <button
          type="button"
          onClick={() => openChat(item.ask)}
          className="btn btn-line min-h-12 flex-wrap gap-x-2 gap-y-0 px-2 text-[15px]"
        >
          <Sparkles aria-hidden="true" />
          {t.common.askAi}
        </button>
      </div>
    </div>
  );
}
