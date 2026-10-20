"use client";

import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {product.brand && (
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {product.brand}
          </span>
        )}
        {product.isFeatured && (
          <span className="rounded-full bg-brand-accent px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
            {t.common.featured}
          </span>
        )}
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            product.condition === "refurbished"
              ? "bg-violet-600 text-white"
              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          )}
        >
          {t.product.condition[product.condition]}
        </span>
      </div>

      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {product.name}
        </h1>
        {product.model && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{product.model}</p>
        )}
      </div>

      <div className="rounded-3xl border border-slate-200/60 bg-white/70 p-5 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-3xl font-bold text-brand dark:text-brand-light">
            {publicPriceLabel(product.priceMin, product.priceMax, locale, {
              onRequest: t.common.priceOnRequest,
              approx: t.common.approxPrice,
            })}
          </p>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
              product.inStock
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
            )}
          >
            {product.inStock ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {product.inStock ? t.common.inStock : t.common.outOfStock}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {product.inStock
            ? interpolate(t.product.priceNote, { owner })
            : interpolate(t.product.outOfStockNote, { owner })}
        </p>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              openChat(interpolate(t.product.askAiPrompt, { product: product.displayName }))
            }
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-brand to-brand-light px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/30 transition-transform hover:scale-[1.02] sm:col-span-2"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.product.askAi}
          </button>
          <a
            href={whatsappUrl(shop.phone_mobile, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t.product.whatsapp}
          </a>
          <a
            href={telUrl(shop.phone_mobile)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Phone className="h-4 w-4 text-brand-accent" aria-hidden="true" />
            {t.product.call}
          </a>
        </div>
        <a
          href={mapsSearchUrl(shop.shop_name, shop)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:underline"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {shop.address_locality} · {t.common.openInMaps}
        </a>
      </div>

      <ul className="grid gap-2 sm:grid-cols-3">
        {t.product.trust.map((item) => (
          <li
            key={item}
            className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-300"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      {product.description && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
            {t.product.description}
          </h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {product.description}
          </p>
        </section>
      )}

      {product.specs.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-700 dark:text-slate-300">
            {t.product.specs}
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 rounded-3xl border border-slate-200/60 bg-white/60 p-5 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40 sm:grid-cols-2">
            {product.specs.map(([key, value]) => (
              <div
                key={key}
                className="flex justify-between gap-4 border-b border-slate-100 py-2 last:border-0 dark:border-slate-700/40"
              >
                <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">{key}</dt>
                <dd className="text-right text-sm text-slate-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
