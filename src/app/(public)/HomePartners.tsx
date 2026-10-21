"use client";

/**
 * Authorized brands: each one a glass tile on a soft gradient band, with
 * the promise (manufacturer warranty) beside them. Which brands appear
 * comes from shop settings.
 */

import { BadgeCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";

export function HomePartners() {
  const { t } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="px-4 sm:px-6 lg:px-8">
      <div className="aurora rise mx-auto grid max-w-7xl items-center gap-10 rounded-[2rem] border border-line/70 bg-paper px-6 py-14 sm:px-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            {t.partners.eyebrow}
          </p>
          <h2 className="mt-5 font-display text-[clamp(2rem,1.5rem+2vw,3.25rem)] font-extrabold text-ink">
            {t.partners.title}
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
            {t.partners.subtitle}
          </p>
          <p className="mt-4 max-w-md text-[15px] text-ink-soft">{t.partners.footnote}</p>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shop.brand_partners.map((brand) => (
            <li
              key={brand}
              className="glass flex h-24 items-center justify-center rounded-2xl font-display text-2xl font-extrabold text-ink shadow-soft transition-transform duration-300 hover:-translate-y-1"
            >
              {brand}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
