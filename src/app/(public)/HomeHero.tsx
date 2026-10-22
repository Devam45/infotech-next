"use client";

/**
 * Home hero, the way a product page opens: the three words the shop does,
 * set large and centred (the last in the spectrum gradient), what the shop
 * is and where, two pill actions, and then the product itself — the real
 * 3D laptop, wide, which opens its lid and turns to the visitor as it
 * scrolls into view.
 *
 * Everything readable is visible on first paint; the 3D loads afterwards.
 */

import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { HeroStage } from "@/components/public/three-d/HeroStage";
import { whatsappUrl } from "@/lib/shop";

export function HomeHero() {
  const { t } = useI18n();
  const shop = useShop();
  const vars = {
    locality: shop.address_locality,
    year: shop.founded_year,
    brands: shop.brand_partners.join(", "),
  };
  const words = t.hero.words;
  const services = t.services.items;

  return (
    <section className="overflow-hidden px-4 pt-10 text-center sm:px-6 lg:pt-16">
      <div className="enter mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          <OpenNowBadge />
          <span className="text-[15px] font-medium text-ink-soft">
            {interpolate(t.hero.eyebrow, vars)}
          </span>
        </div>

        <h1 className="mt-6 font-display text-[clamp(2.9rem,1.2rem+6vw,6.5rem)] font-extrabold text-ink">
          {words.slice(0, -1).join(" ")}{" "}
          <span className="text-gradient">{words[words.length - 1]}</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft sm:text-[21px]">
          {interpolate(t.hero.subtitle, vars)}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.general)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-[17px] font-medium text-brand-ink transition-colors hover:bg-brand/90"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {t.fab.whatsappTooltip}
          </a>
          <Link
            href="/inventory"
            className="group inline-flex h-12 items-center gap-1 px-3 text-[17px] font-medium text-brand hover:underline"
          >
            {t.hero.browse}
            <ChevronRight
              className="h-5 w-5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <div className="enter relative mx-auto mt-6 max-w-6xl" style={{ ["--d" as string]: "150ms" }}>
        <div
          aria-hidden="true"
          className="bg-gradient-brand absolute inset-x-[18%] bottom-[12%] top-[30%] -z-10 rounded-full opacity-25 blur-[90px] dark:opacity-40"
        />
        <HeroStage
          className="aspect-[4/3] w-full sm:aspect-[16/9]"
          title={shop.short_name}
          tiles={[services.laptops.title, services.repairs.title, services.cctv.title]}
          label={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
        />
      </div>
    </section>
  );
}
