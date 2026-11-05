"use client";

import Image from "next/image";
import { m } from "framer-motion";
import { Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { telUrl } from "@/lib/shop";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import { SHOP_PHOTOS } from "@/lib/photos";

// Sections render visible on the server; the scroll entrance is CSS (.rise).
const reveal = { className: "rise" } as const;

const card = "rounded-3xl border border-line/70 bg-paper shadow-soft";

export function AboutContent() {
  const { t } = useI18n();
  const shop = useShop();
  const years = new Date().getFullYear() - shop.founded_year;
  const vars = {
    shop: shop.shop_name,
    shortName: shop.short_name,
    locality: shop.address_locality,
    region: shop.address_region,
    brands: shop.brand_partners.join(", "),
    year: shop.founded_year,
    years,
    owner: shop.owner_name,
  };

  return (
    <div className="wall-coral relative">
      <section className="mx-auto flex max-w-6xl items-center gap-10 px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="min-w-0 flex-1">
          <h1 className="enter font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
            {t.about.titleWords.join(" ")}
          </h1>
          <m.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="mt-8 max-w-2xl text-lg leading-relaxed text-ink-soft"
          >
            {interpolate(t.about.intro, vars)}
          </m.p>
        </div>
        {/* A shop stamp with the founding year; decorative, the intro says it in words. */}
        <div
          aria-hidden="true"
          className="hidden h-60 w-60 shrink-0 -rotate-6 flex-col items-center justify-center rounded-full border-[6px] border-double border-brand text-center text-brand lg:flex"
        >
          <span className="max-w-[80%] truncate font-display text-lg font-bold">
            {shop.short_name}
          </span>
          <span className="my-1 font-display text-6xl font-extrabold leading-none">
            {shop.founded_year}
          </span>
          <span className="max-w-[80%] truncate text-[15px] font-semibold">
            {shop.address_locality}
          </span>
        </div>
      </section>

      <section className="rise mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <m.div {...reveal}>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t.about.storyTitle}
          </h2>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink">
            {t.about.story.map((p) => (
              <p key={p.slice(0, 24)}>{interpolate(p, vars)}</p>
            ))}
          </div>
          <Image
            src={SHOP_PHOTOS.shopShelves.src}
            width={SHOP_PHOTOS.shopShelves.width}
            height={SHOP_PHOTOS.shopShelves.height}
            alt={interpolate(t.photos.shopShelves, vars)}
            sizes="(min-width: 896px) 832px, 100vw"
            className="mt-10 aspect-[4/3] w-full rounded-3xl bg-sheet object-cover shadow-soft sm:aspect-[119/54]"
          />
        </m.div>
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <m.div {...reveal} className="mx-auto max-w-2xl text-center">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t.about.valuesTitle}
          </h2>
          <p className="mt-3 text-base text-ink-soft">{t.about.valuesSubtitle}</p>
        </m.div>
        <ul className="mx-auto mt-12 grid max-w-5xl gap-x-16 gap-y-10 sm:grid-cols-2">
          {t.about.values.map((value, i) => {
            return (
              <m.li
                key={value.title}
                {...reveal}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="border-t-2 border-ink/10 pt-5"
              >
                <h3 className="font-display text-2xl font-bold text-ink">{value.title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-ink-soft">
                  {value.description}
                </p>
              </m.li>
            );
          })}
        </ul>
      </section>

      {shop.quality_policy && (
        <section className="rise mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <m.figure {...reveal} className={`${card} p-8`}>
            <blockquote className="font-display text-xl italic leading-relaxed text-ink sm:text-2xl">
              &ldquo;{shop.quality_policy}&rdquo;
            </blockquote>
            <figcaption className="mt-4 text-[15px] font-semibold text-ink-soft">
              — {t.about.policyTitle}
            </figcaption>
          </m.figure>
        </section>
      )}

      <section className="rise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <m.div {...reveal}>
            <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.5rem)] font-bold text-ink">
              {t.about.teamTitle}
            </h2>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink">
              {t.about.team.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <p className="mt-6 text-[15px] font-semibold text-ink">
              {interpolate(t.about.signature, vars)}
            </p>
          </m.div>
        </div>
      </section>

      <ClosingCoupon
        title={t.about.finalTitle}
        body={t.about.finalBody}
        whatsappMessage={interpolate(t.wa.about, vars)}
        whatsappLabel={t.common.whatsappUs}
        third={{
          href: telUrl(shop.phone_mobile),
          label: t.about.call,
          icon: <Phone className="h-5 w-5" aria-hidden="true" />,
        }}
      />
    </div>
  );
}
