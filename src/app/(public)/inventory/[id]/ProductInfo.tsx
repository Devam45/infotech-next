"use client";

/**
 * The product's buying board: name, then price, stock, the owner's price
 * note and the ways to act — WhatsApp first (how customers actually buy),
 * call, ask the assistant, directions. Then why buy here, the description
 * and the specs.
 */

import { Check, MapPin, MessageCircle, Phone, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { mapsSearchUrl, telUrl, whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";

export interface ProductInfoData {
  name: string;
  displayName: string;
  brand: string | null;
  model: string | null;
  description: string | null;
  condition: "new" | "refurbished";
  isFeatured: boolean;
  inStock: boolean;
  priceMin: number | null;
  priceMax: number | null;
  specs: Array<[string, string]>;
}

export function ProductInfo({ product }: { product: ProductInfoData }) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;
  const waMessage = interpolate(t.wa.product, { product: product.displayName });
  const meta = [
    product.brand,
    t.product.condition[product.condition],
    product.isFeatured ? t.common.featured : null,
  ].filter(Boolean);

  return (
    <div>
      <h1 className="text-balance font-display text-[clamp(1.875rem,1.4rem+1.7vw,2.875rem)]">
        {product.name}
      </h1>
      <p className="mt-3 text-lg text-ink-soft">
        {[...meta, product.model].filter(Boolean).join(", ")}
      </p>

      <div className="surface mt-7 p-5 sm:p-8 md:p-5 lg:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <p className="tabular font-display text-[clamp(1.375rem,1.2rem+0.8vw,1.875rem)]">
            {publicPriceLabel(product.priceMin, product.priceMax, locale, {
              onRequest: t.common.priceOnRequest,
              approx: t.common.approxPrice,
            })}
          </p>
          <p className={cn("text-lg font-bold", product.inStock ? "text-ok" : "text-danger")}>
            {product.inStock ? t.common.inStock : t.common.outOfStock}
          </p>
        </div>
        <p className="mt-2">
          {product.inStock
            ? interpolate(t.product.priceNote, { owner })
            : interpolate(t.product.outOfStockNote, { owner })}
        </p>
        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-2.5">
          <a
            href={whatsappUrl(shop.phone_mobile, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-wa col-span-full"
          >
            <MessageCircle aria-hidden="true" />
            {t.product.whatsapp}
          </a>
          <a href={telUrl(shop.phone_mobile)} className="btn btn-line">
            <Phone aria-hidden="true" />
            {t.product.call}
          </a>
          <button
            type="button"
            onClick={() =>
              openChat(interpolate(t.product.askAiPrompt, { product: product.displayName }))
            }
            className="btn btn-main"
          >
            <Sparkles aria-hidden="true" />
            {t.product.askAi}
          </button>
        </div>
        <a
          href={mapsSearchUrl(shop.shop_name, shop)}
          target="_blank"
          rel="noopener noreferrer"
          className="link mt-3"
        >
          <MapPin className="h-5 w-5" aria-hidden="true" />
          {shop.address_locality}: {t.common.openInMaps}
        </a>
      </div>

      <ul className="mt-7 grid gap-x-6 gap-y-2.5 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
        {t.product.trust.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-1 h-5 w-5 shrink-0 text-ok" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      {product.description && (
        <section className="mt-12">
          <h2 className="font-display text-2xl">{t.product.description}</h2>
          <p className="mt-3 max-w-[62ch] whitespace-pre-line text-lg">{product.description}</p>
        </section>
      )}

      {product.specs.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl">{t.product.specs}</h2>
          <dl className="surface mt-4 divide-y divide-line px-5 py-1">
            {product.specs.map(([key, value]) => (
              <div key={key} className="grid grid-cols-[2fr_3fr] gap-4 py-3">
                <dt className="text-ink-soft">{key}</dt>
                <dd className="break-words font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
