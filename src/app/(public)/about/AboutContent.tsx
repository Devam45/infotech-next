"use client";

import Image from "next/image";
import { Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { telUrl } from "@/lib/shop";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import { PageHead } from "@/components/public/PageHead";
import { SHOP_PHOTOS } from "@/lib/photos";

const TITLE = "painted font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)]";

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
    <>
      <PageHead
        field="maroon"
        title={t.about.titleWords.join(" ")}
        intro={interpolate(t.about.intro, vars)}
      />

      <section className="px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <h2 className={TITLE}>{t.about.storyTitle}</h2>
            <div className="mt-7 max-w-[62ch] space-y-5 text-lg">
              {t.about.story.map((p) => (
                <p key={p.slice(0, 24)}>{interpolate(p, vars)}</p>
              ))}
            </div>
          </div>
          <div className="grid gap-6 lg:pt-4">
            <Image
              src={SHOP_PHOTOS.shopFront.src}
              width={SHOP_PHOTOS.shopFront.width}
              height={SHOP_PHOTOS.shopFront.height}
              alt={interpolate(t.photos.shopFront, vars)}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="rise w-full border-[10px] border-white shadow-lift lg:rotate-1"
            />
            <Image
              src={SHOP_PHOTOS.shopShelves.src}
              width={SHOP_PHOTOS.shopShelves.width}
              height={SHOP_PHOTOS.shopShelves.height}
              alt={interpolate(t.photos.shopShelves, vars)}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="rise w-full border-[10px] border-white shadow-lift lg:-rotate-1"
            />
          </div>
        </div>
      </section>

      <section className="field-mari px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="max-w-[20ch] font-display text-[clamp(2.25rem,1.4rem+3vw,4rem)] text-[#6e1536]">
            {t.about.valuesTitle}
          </h2>
          <p className="mt-4 max-w-[56ch] text-lg">{t.about.valuesSubtitle}</p>
          <ul className="mt-10 grid gap-x-14 gap-y-9 sm:grid-cols-2">
            {t.about.values.map((value) => (
              <li key={value.title}>
                <h3 className="font-display text-2xl text-[#6e1536] sm:text-3xl">{value.title}</h3>
                <p className="mt-2 max-w-[52ch] text-lg">{value.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {shop.quality_policy && (
            <figure className="board rise p-7 sm:p-10">
              <blockquote className="font-display text-[clamp(1.4rem,1.1rem+1.3vw,2.1rem)] leading-snug">
                “{shop.quality_policy}”
              </blockquote>
              <figcaption className="mt-5 font-bold">{t.about.policyTitle}</figcaption>
            </figure>
          )}
          <div>
            <h2 className={TITLE}>{t.about.teamTitle}</h2>
            <div className="mt-6 max-w-[60ch] space-y-4 text-lg">
              {t.about.team.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <p className="mt-6 font-display text-2xl">{interpolate(t.about.signature, vars)}</p>
          </div>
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
          icon: <Phone aria-hidden="true" />,
        }}
      />
    </>
  );
}
