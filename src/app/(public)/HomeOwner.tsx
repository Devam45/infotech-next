"use client";

/**
 * Rahul's letter: his photo at the counter beside a first-person note in a
 * lifted card, with the two things a reader wants next — call him, or
 * find the shop.
 */

import Image from "next/image";
import { MapPin, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { mapsSearchUrl, telUrl } from "@/lib/shop";
import { SHOP_PHOTOS } from "@/lib/photos";

export function HomeOwner() {
  const { t } = useI18n();
  const shop = useShop();
  const years = new Date().getFullYear() - shop.founded_year;
  const vars = {
    shop: shop.shop_name,
    locality: shop.address_locality,
    year: shop.founded_year,
    years,
    owner: shop.owner_name,
  };

  return (
    <section className="wall-violet px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <article className="surface rise mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] lg:grid-cols-[1fr_1.15fr]">
        <div className="relative">
          <Image
            src={SHOP_PHOTOS.shopCounter.src}
            width={SHOP_PHOTOS.shopCounter.width}
            height={SHOP_PHOTOS.shopCounter.height}
            alt={interpolate(t.photos.shopCounter, vars)}
            sizes="(min-width: 1024px) 850px, 100vw"
            className="h-full min-h-72 w-full bg-sheet object-cover"
          />
        </div>

        <div className="p-8 sm:p-12">
          <h2 className="font-display text-[clamp(2.1rem,1.5rem+2.4vw,3.5rem)] font-extrabold text-ink">
            {t.owner.title}
          </h2>
          <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink-soft">
            {t.owner.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{interpolate(paragraph, vars)}</p>
            ))}
          </div>
          <p className="mt-8 font-display text-2xl font-bold italic text-ink">
            {interpolate(t.owner.signature, vars)}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={telUrl(shop.phone_mobile)}
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-brand px-5 text-[15px] font-semibold text-brand-ink shadow-glow transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              {t.owner.tapToCall}
            </a>
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-line bg-paper px-5 text-[15px] font-semibold text-ink transition-transform duration-200 hover:-translate-y-0.5"
            >
              <MapPin className="h-5 w-5 text-brand" aria-hidden="true" />
              {shop.address_locality}
            </a>
          </div>
        </div>
      </article>
    </section>
  );
}
