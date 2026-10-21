"use client";

/**
 * Rahul's letter: written in the first person on a paper sheet with a
 * scalloped edge, and a tear-off strip below the perforation with the two
 * things a reader wants next — call him, or find the shop.
 *
 * The photo of Rahul at the counter heads the sheet.
 */

import Image from "next/image";
import { MapPin, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { mapsSearchUrl, telUrl } from "@/lib/shop";
import { SHOP_PHOTOS } from "@/lib/photos";

/** Scalloped bottom edge, cut from the sheet with a mask (a shape, not a fill). */
const SCALLOP = {
  WebkitMask: "radial-gradient(10px at 50% 100%, #0000 98%, #000) bottom / 24px 100% repeat-x",
  mask: "radial-gradient(10px at 50% 100%, #0000 98%, #000) bottom / 24px 100% repeat-x",
} as const;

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
    <section className="bg-sheet px-4 py-24 sm:px-6">
      <article className="rise mx-auto max-w-2xl">
        <div className="bg-paper px-7 pb-14 pt-12 sm:px-14" style={SCALLOP}>
          <Image
            src={SHOP_PHOTOS.ownerCounter.src}
            width={SHOP_PHOTOS.ownerCounter.width}
            height={SHOP_PHOTOS.ownerCounter.height}
            alt={interpolate(t.photos.ownerCounter, vars)}
            sizes="(min-width: 672px) 560px, 100vw"
            className="mb-10 aspect-[4/3] w-full object-cover"
          />
          <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] font-bold text-ink">
            {t.owner.title}
          </h2>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink">
            {t.owner.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{interpolate(paragraph, vars)}</p>
            ))}
          </div>
          <p className="mt-10 font-display text-2xl font-bold italic text-ink">
            {interpolate(t.owner.signature, vars)}
          </p>
        </div>

        <div className="perforation mx-6 mt-3 flex flex-wrap gap-x-6 gap-y-1 pt-5">
          <a
            href={telUrl(shop.phone_mobile)}
            className="inline-flex min-h-11 items-center gap-2 text-[17px] font-semibold text-ink hover:text-brand"
          >
            <Phone className="h-5 w-5" aria-hidden="true" />
            {t.owner.tapToCall}
          </a>
          <a
            href={mapsSearchUrl(shop.shop_name, shop)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-[17px] font-semibold text-ink hover:text-brand"
          >
            <MapPin className="h-5 w-5" aria-hidden="true" />
            {shop.address_locality}
          </a>
        </div>
      </article>
    </section>
  );
}
