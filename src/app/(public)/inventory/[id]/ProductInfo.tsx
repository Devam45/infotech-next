"use client";

/**
 * The product's buying card: brand line, name, then a lifted card with the
 * price range, stock, the owner's price note and the ways to act —
 * WhatsApp first (how customers actually buy), call, ask the assistant,
 * directions. Then why buy here, the description and a real spec table.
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

const ACTION =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold transition-[background-color,transform] duration-200 hover:-translate-y-0.5 active:scale-[0.98]";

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
      <h1 className="font-display text-[clamp(2.25rem,1.5rem+2.6vw,3.75rem)] font-extrabold text-ink">
        {product.name}
      </h1>
      <p className="mt-3 text-[15px] font-medium text-ink-soft">
        {[...meta, product.model].filter(Boolean).join(" · ")}
      </p>

      <div className="surface mt-8 overflow-hidden rounded-3xl">
        <div className="aurora flex min-h-[112px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-5">
          <p className="tabular font-display text-[clamp(1.9rem,1.5rem+1.4vw,2.6rem)] font-extrabold text-ink">
            {publicPriceLabel(product.priceMin, product.priceMax, locale, {
              onRequest: t.common.priceOnRequest,
              approx: t.common.approxPrice,
            })}
          </p>
          <p
            className={cn(
              "flex items-center gap-2 rounded-full px-3 py-1 text-[15px] font-semibold",
              product.inStock ? "bg-ok/10 text-ok" : "bg-danger/10 text-danger",
            )}
          >
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full", product.inStock ? "bg-ok" : "bg-danger")}
            />
            {product.inStock ? t.common.inStock : t.common.outOfStock}
          </p>
        </div>

        <div className="border-t border-line/70 px-6 pb-6 pt-5">
          <p className="text-[15px] text-ink-soft">
            {product.inStock
              ? interpolate(t.product.priceNote, { owner })
              : interpolate(t.product.outOfStockNote, { owner })}
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <a
              href={whatsappUrl(shop.phone_mobile, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ACTION} bg-wa text-white shadow-soft hover:bg-wa/90 sm:col-span-2`}
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              {t.product.whatsapp}
            </a>
            <a
              href={telUrl(shop.phone_mobile)}
              className={`${ACTION} border border-line bg-paper text-ink hover:bg-sheet`}
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              {t.product.call}
            </a>
            <button
              type="button"
              onClick={() =>
                openChat(interpolate(t.product.askAiPrompt, { product: product.displayName }))
              }
              className={`${ACTION} bg-gradient-brand text-white shadow-glow`}
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              {t.product.askAi}
            </button>
          </div>
          <a
            href={mapsSearchUrl(shop.shop_name, shop)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink hover:text-brand"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {shop.address_locality} · {t.common.openInMaps}
          </a>
        </div>
      </div>

      <ul className="mt-6 grid gap-x-6 gap-y-2 sm:grid-cols-3">
        {t.product.trust.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2 rounded-2xl bg-paper px-3 py-2.5 text-[15px] text-ink"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      {product.description && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-ink">{t.product.description}</h2>
          <p className="mt-3 max-w-[62ch] whitespace-pre-line text-[17px] leading-relaxed text-ink">
            {product.description}
          </p>
        </section>
      )}

      {product.specs.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-ink">{t.product.specs}</h2>
          <table className="surface mt-4 w-full border-separate border-spacing-0 overflow-hidden rounded-2xl text-[15px]">
            <tbody>
              {product.specs.map(([key, value]) => (
                <tr key={key} className="border-b border-line last:border-0">
                  <th scope="row" className="w-2/5 px-5 py-3 text-left font-medium text-ink-soft">
                    {key}
                  </th>
                  <td className="px-5 py-3 text-ink">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
