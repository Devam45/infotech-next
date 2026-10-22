"use client";

/**
 * The shop in three real numbers — years in the locality, authorized brands,
 * languages the assistant speaks — counting up once as they come into view,
 * then the brands themselves on a slow endless strip. Every number comes
 * from shop settings or the site's own config, never typed in.
 */

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { LOCALES } from "@/i18n/config";
import { useShop } from "@/components/providers/ShopProvider";

/** Shows `value`; counts up from 0 the first time it scrolls into view. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min((now - start) / 1400, 1);
        setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular">
      {shown}
    </span>
  );
}

export function HomePartners() {
  const { t } = useI18n();
  const shop = useShop();
  const stats = [
    {
      value: new Date().getFullYear() - shop.founded_year,
      label: interpolate(t.owner.statYears, { locality: shop.address_locality }),
    },
    { value: shop.brand_partners.length, label: t.owner.statBrands },
    { value: LOCALES.length, label: t.owner.statLanguages },
  ];

  return (
    <section className="overflow-hidden bg-sheet py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="rise mx-auto max-w-3xl font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)] font-extrabold text-ink">
          {t.partners.title}
        </h2>
        <p className="rise mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft sm:text-xl">
          {t.partners.subtitle}
        </p>

        <dl className="mt-16 grid gap-10 sm:grid-cols-3">
          {stats.map((s) => (
            // Label first for readers; shown under the number.
            <div key={s.label} className="rise flex flex-col-reverse">
              <dt className="mt-3 text-[17px] font-medium text-ink-soft">{s.label}</dt>
              <dd className="font-display text-[clamp(3.5rem,2rem+5vw,6rem)] font-extrabold leading-none">
                <span className="text-gradient">
                  <CountUp value={s.value} />
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {shop.brand_partners.length > 0 && (
        <div className="mt-20 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
          <ul className="marquee gap-4" aria-label={t.partners.eyebrow}>
            {/* Rendered twice for the seamless loop; the copy is hidden from readers. */}
            {[0, 1].map((copy) =>
              shop.brand_partners.map((brand) => (
                <li
                  key={`${copy}-${brand}`}
                  aria-hidden={copy === 1}
                  className="flex h-28 w-56 shrink-0 items-center justify-center rounded-[1.75rem] bg-paper font-display text-3xl font-extrabold text-ink"
                >
                  {brand}
                </li>
              )),
            )}
          </ul>
        </div>
      )}

      <p className="rise mx-auto mt-14 max-w-xl px-4 text-center text-[15px] text-ink-soft">
        {t.partners.footnote}
      </p>
    </section>
  );
}
