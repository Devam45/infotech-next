"use client";

/**
 * The brands the shop deals in, each as its own dealer sign on the wall,
 * opening the stock of that brand. The brands come from shop settings, the
 * counts from today's stock.
 */

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";

export function HomePartners({ stock }: { stock: Record<string, number> }) {
  const { t } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2 lg:items-end">
          <h2 className="t-section font-display">{t.partners.title}</h2>
          <p className="max-w-xl text-lg text-ink-soft">{t.partners.subtitle}</p>
        </div>
        <ul aria-label={t.partners.eyebrow} className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {shop.brand_partners.map((brand) => {
            const count = stock[brand.trim().toLowerCase()] ?? 0;
            return (
              <li key={brand} className="max-md:last:odd:col-span-2">
                <Link
                  href={`/inventory?brand=${encodeURIComponent(brand)}`}
                  className="group flex min-h-32 flex-col justify-between rounded-2xl bg-mist p-5 transition-[transform,background-color] duration-200 active:scale-[0.98] sm:min-h-40 sm:p-6 [@media(hover:hover)]:hover:bg-haze"
                >
                  <span className="font-display text-[clamp(1.625rem,1.1rem+1.8vw,2.75rem)] leading-none text-aqua">
                    {brand}
                  </span>
                  <span className="mt-4 underline-offset-4 group-hover:underline">
                    {count > 0
                      ? interpolate(t.table.inStock, { count })
                      : interpolate(t.walk.askOwner, {
                          owner: shop.owner_name.split(" ")[0] ?? shop.owner_name,
                        })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 max-w-3xl text-ink-soft">{t.partners.footnote}</p>
      </div>
    </section>
  );
}
