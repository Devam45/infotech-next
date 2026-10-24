"use client";

/**
 * Authorized brands, the way a computer shop shows them: dealer stickers
 * stuck on a laptop's palm rest, seen up close — brushed aluminium, the
 * keyboard's edge, the trackpad — beside the promise they carry (full
 * manufacturer warranty). Which brands appear comes from shop settings.
 */

import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";

/** Where each sticker sits on the palm rest (% of its box) and its tilt. */
const SPOTS = [
  { left: 6, top: 54, r: -4 },
  { left: 22, top: 70, r: 3 },
  { left: 68, top: 56, r: 2.5 },
  { left: 80, top: 72, r: -3 },
  { left: 10, top: 82, r: 1.5 },
  { left: 72, top: 86, r: -1.5 },
];

/** Sticker finishes, in the dealer-sticker colours shops know. */
const FINISH = [
  "from-[#1d4ed8] to-[#0b2a8a] text-white",
  "from-[#f4f4f5] to-[#d4d4d8] text-[#16131f]",
  "from-[#16131f] to-[#3f3f46] text-white",
  "from-[#c8102e] to-[#7f1d1d] text-white",
  "from-[#0f766e] to-[#064e3b] text-white",
  "from-[#ffd23f] to-[#f59e0b] text-[#16131f]",
];

export function HomePartners() {
  const { t } = useI18n();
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

        {/* The palm rest, seen from above. */}
        <div className="rise relative aspect-[16/10] w-full overflow-hidden rounded-[2rem] shadow-lift [background:repeating-linear-gradient(90deg,rgb(255_255_255/0.22)_0_1px,rgb(0_0_0/0.035)_1px_3px),linear-gradient(160deg,#e3e7ee,#b8bfcb)]">
          <div
            aria-hidden="true"
            className="absolute inset-x-[8%] top-[6%] h-[38%] rounded-xl [background:repeating-linear-gradient(90deg,#1f232c_0_6.6%,transparent_6.6%_7.6%),#8c93a0] [mask:repeating-linear-gradient(180deg,#000_0_19%,transparent_19%_25%)]"
          />
          <div
            aria-hidden="true"
            className="absolute left-[34%] right-[34%] top-[52%] h-[38%] rounded-2xl bg-gradient-to-b from-[#cdd2db] to-[#bfc5cf] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
          />
          <ul aria-label={t.partners.eyebrow}>
            {shop.brand_partners.map((brand, i) => {
              const spot = SPOTS[i % SPOTS.length]!;
              return (
                <li
                  key={brand}
                  className={`absolute rounded-md bg-gradient-to-br px-[0.9em] py-[0.45em] font-display text-[clamp(0.85rem,1.5vw,1.4rem)] font-extrabold shadow-[0_2px_3px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.35)] ${FINISH[i % FINISH.length]}`}
                  style={{
                    left: `${spot.left}%`,
                    top: `${spot.top}%`,
                    transform: `rotate(${spot.r}deg)`,
                  }}
                >
                  {brand}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
