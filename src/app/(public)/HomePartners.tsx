"use client";

/**
 * Authorized brands on the shop's pegboard wall: one card-stock tag per
 * brand, hung on a chrome peg, carrying what is in stock from that brand
 * today and its price range, and opening the inventory filtered to it.
 * Which brands appear comes from shop settings; the stock is live.
 */

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import type { TableStock } from "@/components/public/table/DemoTable";

/** Each tag hangs a little off true, and every second one lower on the board. */
const TILT = [-3, 2.5, -1.5, 3, -2.5, 1.5];

export function HomePartners({ stock }: { stock: Record<string, TableStock> }) {
  const { t, locale } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="wall-sunset overflow-hidden py-24 lg:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:px-8">
        <div className="rise">
          <h2 className="font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)] font-extrabold text-ink">
            {t.partners.title}
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            {t.partners.subtitle}
          </p>
          <p className="mt-4 max-w-md text-[17px] font-semibold text-ink">
            {interpolate(t.hero.eyebrow, {
              locality: shop.address_locality,
              year: shop.founded_year,
            })}
          </p>
          <p className="mt-4 max-w-md text-[15px] text-ink-soft">{t.partners.footnote}</p>
        </div>

        <div className="pegboard rise rounded-[2rem] px-5 pb-10 pt-8 sm:px-8">
          <ul
            aria-label={t.partners.eyebrow}
            className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6"
          >
            {shop.brand_partners.map((brand, i) => {
              const inStock = stock[brand.trim().toLowerCase()];
              return (
                <li
                  key={brand}
                  className={i % 2 === 1 ? "mt-8" : undefined}
                  style={{ transform: `rotate(${TILT[i % TILT.length]}deg)` }}
                >
                  <Link
                    href={`/inventory?brand=${encodeURIComponent(brand)}`}
                    className="peg-tag spec-tag surface relative block rounded-xl px-4 pb-3 pt-7 text-left shadow-lift"
                  >
                    <span aria-hidden="true" className="peg" />
                    <span className="block font-display text-[clamp(1.5rem,1rem+1.4vw,2.1rem)] font-extrabold leading-none text-ink">
                      {brand}
                    </span>
                    <span className="tabular mt-2 block text-[15px] leading-snug text-ink">
                      {inStock ? (
                        <>
                          {interpolate(t.table.inStock, { count: inStock.count })}
                          <br />
                          <span className="whitespace-nowrap font-semibold">
                            {publicPriceLabel(inStock.min, inStock.max, locale, {
                              onRequest: t.common.priceOnRequest,
                              approx: t.common.approxPrice,
                            })}
                          </span>
                        </>
                      ) : (
                        t.table.askForOptions
                      )}
                    </span>
                    <span className="mt-2 inline-flex min-h-9 items-center gap-0.5 text-[15px] font-semibold text-brand">
                      {t.table.open}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
