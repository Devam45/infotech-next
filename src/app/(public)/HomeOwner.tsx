"use client";

/**
 * The owner's word: the real counter in a photo beside a first-person note,
 * with the two things a reader wants next: call, or find the shop.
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
    <section className="bg-sheet px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <Image
          src={SHOP_PHOTOS.shopCounter.src}
          width={SHOP_PHOTOS.shopCounter.width}
          height={SHOP_PHOTOS.shopCounter.height}
          alt={interpolate(t.photos.shopCounter, vars)}
          sizes="(min-width: 1024px) 620px, 100vw"
          className="rise w-full border-[10px] border-white shadow-lift lg:-rotate-1"
        />
        <div>
          <h2 className="painted font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)]">
            {t.owner.title}
          </h2>
          <div className="mt-6 max-w-[60ch] space-y-4 text-lg">
            {t.owner.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{interpolate(paragraph, vars)}</p>
            ))}
          </div>
          <p className="mt-6 font-display text-3xl">{interpolate(t.owner.signature, vars)}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={telUrl(shop.phone_mobile)} className="btn btn-main">
              <Phone aria-hidden="true" />
              {t.owner.tapToCall}
            </a>
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line"
            >
              <MapPin aria-hidden="true" />
              {t.footer.directions}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
