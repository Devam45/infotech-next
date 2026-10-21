"use client";

import { PageArt } from "@/components/public/three-d/PageArt";
import Image from "next/image";
import { motion } from "framer-motion";
import { Award, MapPin, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { WeeklyHoursList } from "@/components/public/WeeklyHoursList";
import { addressLines, mapsSearchUrl, telUrl } from "@/lib/shop";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import { SHOP_PHOTOS } from "@/lib/photos";

// Sections render visible on the server; the scroll entrance is CSS (.rise).
const reveal = { className: "rise" } as const;

const card = "rounded-3xl border border-line/70 bg-paper shadow-soft";

export function AboutContent() {
  const { t, locale } = useI18n();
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
    <div className="relative">
      <section className="mx-auto flex max-w-6xl items-center gap-10 px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="min-w-0 flex-1">
          <h1 className="enter font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
            {t.about.titleWords.join(" ")}
          </h1>
          <motion.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="mt-8 max-w-2xl text-lg leading-relaxed text-ink-soft"
          >
            {interpolate(t.about.intro, vars)}
          </motion.p>
        </div>
        <PageArt devices={["desktop", "router", "chip"]} />
      </section>

      <section className="rise mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal}>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t.about.storyTitle}
          </h2>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink">
            {t.about.story.map((p) => (
              <p key={p.slice(0, 24)}>{interpolate(p, vars)}</p>
            ))}
          </div>
          <Image
            src={SHOP_PHOTOS.shopInterior.src}
            width={SHOP_PHOTOS.shopInterior.width}
            height={SHOP_PHOTOS.shopInterior.height}
            alt={interpolate(t.photos.shopInterior, vars)}
            sizes="(min-width: 896px) 832px, 100vw"
            className="mt-10 aspect-[4/3] w-full object-cover"
          />
        </motion.div>
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t.about.valuesTitle}
          </h2>
          <p className="mt-3 text-base text-ink-soft">{t.about.valuesSubtitle}</p>
        </motion.div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {t.about.values.map((value, i) => {
            return (
              <motion.li
                key={value.title}
                {...reveal}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="rounded-3xl border border-line/70 bg-paper p-7 shadow-soft"
              >
                <h3 className="font-display text-2xl font-bold text-ink">{value.title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-ink-soft">
                  {value.description}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </section>

      {shop.quality_policy && (
        <section className="rise mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <motion.figure {...reveal} className={`${card} p-8`}>
            <figcaption className="flex items-center gap-3 text-[15px] font-semibold text-brand">
              <Award className="h-5 w-5" aria-hidden="true" />
              {t.about.policyTitle}
            </figcaption>
            <blockquote className="mt-4 font-display text-xl italic leading-relaxed text-ink sm:text-2xl">
              &ldquo;{shop.quality_policy}&rdquo;
            </blockquote>
          </motion.figure>
        </section>
      )}

      <section className="rise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <motion.div {...reveal}>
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
          </motion.div>
        </div>
      </section>

      <section className="rise mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal} className={`${card} p-8`}>
          <div className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10">
              <MapPin className="h-6 w-6 text-brand" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">{t.about.visitTitle}</h2>
              <p className="text-[15px] text-ink-soft">{t.about.visitBody}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-[13px] font-semibold text-ink-soft">{t.about.address}</h3>
              <address className="mt-2 text-base not-italic leading-relaxed text-ink">
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              <a
                href={mapsSearchUrl(shop.shop_name, shop)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {t.common.openInMaps}
              </a>
            </div>
            <div>
              <h3 className="text-[13px] font-semibold text-ink-soft">{t.about.hours}</h3>
              <WeeklyHoursList hours={shop.weekly_hours} t={t} locale={locale} className="mt-2" />
            </div>
          </div>
        </motion.div>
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
