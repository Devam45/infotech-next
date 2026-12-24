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
import { PAINTS } from "@/components/public/PhotoPlate";

export function HomePartners({ stock }: { stock: Record<string, number> }) {
  const { t } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2 lg:items-end">
          <h2 className="font-display text-[clamp(2.25rem,1.3rem+3.2vw,4rem)]">
            {t.partners.title}
          </h2>
          <p className="max-w-xl text-lg">{t.partners.subtitle}</p>
        </div>
        <ul aria-label={t.partners.eyebrow} className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {shop.brand_partners.map((brand, i) => {
            const count = stock[brand.trim().toLowerCase()] ?? 0;
            return (
              <li key={brand} className="max-md:last:odd:col-span-2">
                <Link
                  href={`/inventory?brand=${encodeURIComponent(brand)}`}
                  style={PAINTS[i % PAINTS.length]}
                  className="group flex min-h-36 flex-col justify-between rounded-3xl p-5 transition-transform duration-300 ease-pop active:scale-[0.98] sm:min-h-48 sm:p-7 [@media(hover:hover)]:hover:-rotate-1 [@media(hover:hover)]:hover:scale-[1.02]"
                >
                  <span className="font-display text-[clamp(2.3rem,1rem+4.2vw,4.75rem)] leading-[0.9]">
                    {brand}
                  </span>
                  <span className="mt-4 font-bold underline-offset-4 group-hover:underline">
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
        <p className="mt-6 max-w-3xl">{t.partners.footnote}</p>
      </div>
    </section>
  );
}
