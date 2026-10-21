"use client";

/**
 * Authorized brands, printed on a card the way a programme lists its
 * patrons: a paper card, slightly tilted, on a blue field that crops it.
 * Which brands appear comes from shop settings.
 */

import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";

export function HomePartners() {
  const { t } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="h-[34rem] overflow-hidden bg-brand px-4 pt-16 sm:h-[38rem] sm:pt-20">
      <div className="rise mx-auto w-full max-w-2xl rotate-[-1.5deg] bg-paper px-7 pb-40 pt-12 text-center sm:px-14">
        <h2 className="font-display text-[clamp(1.9rem,1.4rem+1.8vw,2.75rem)] font-bold text-ink">
          {t.partners.title}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-[17px] text-ink-soft">{t.partners.subtitle}</p>
        <p className="mx-auto mt-8 max-w-lg font-display text-[clamp(1.6rem,1.2rem+1.4vw,2.25rem)] font-bold leading-[1.5] text-ink">
          {shop.brand_partners.map((brand, i) => (
            <span key={brand}>
              {i > 0 && (
                <span className="px-2 text-ink-soft" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="whitespace-nowrap">{brand}</span>
            </span>
          ))}
        </p>
        <p className="mx-auto mt-8 max-w-sm text-[15px] text-ink-soft">{t.partners.footnote}</p>
      </div>
    </section>
  );
}
