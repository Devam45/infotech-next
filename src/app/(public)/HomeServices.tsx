"use client";

/**
 * What the shop does, as its menu board: each service a line in large type
 * with one sentence beside it, linking to the stock or to the shop.
 */

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { SHOP_PHOTOS } from "@/lib/photos";

const SERVICES = [
  { key: "laptops", href: "/inventory?category=laptops" },
  { key: "desktops", href: "/inventory?category=desktops" },
  { key: "repairs", href: "/contact" },
  { key: "printers", href: "/inventory?category=printers" },
  { key: "cctv", href: "/inventory?category=cctv" },
  { key: "networking", href: "/inventory?category=networking" },
] as const;

export function HomeServices() {
  const { t } = useI18n();
  const shop = useShop();

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="rise lg:col-span-4">
          <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,4rem)] font-bold text-ink">
            {t.services.title}
          </h2>
          <p className="mt-5 max-w-sm text-lg text-ink-soft">
            {interpolate(t.services.subtitle, { locality: shop.address_locality })}
          </p>
          <Image
            src={SHOP_PHOTOS.repairBench.src}
            width={SHOP_PHOTOS.repairBench.width}
            height={SHOP_PHOTOS.repairBench.height}
            alt={interpolate(t.photos.repairBench, { shop: shop.shop_name })}
            sizes="(min-width: 1024px) 400px, 100vw"
            className="mt-10 aspect-[4/3] w-full max-w-md object-cover"
          />
        </div>

        <ul className="lg:col-span-8">
          {SERVICES.map(({ key, href }) => {
            const item = t.services.items[key];
            return (
              <li key={key} className="rise">
                <Link
                  href={href}
                  className="group grid gap-x-8 gap-y-1 px-4 py-5 transition-colors hover:bg-paper sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto] sm:items-center"
                >
                  <span className="font-display text-[clamp(1.9rem,1.4rem+1.6vw,2.75rem)] font-bold text-ink transition-colors group-hover:text-brand">
                    {item.title}
                  </span>
                  <span className="text-[17px] leading-snug text-ink-soft">{item.description}</span>
                  <ArrowRight
                    className="hidden h-6 w-6 text-ink transition-transform group-hover:translate-x-1 group-hover:text-brand sm:block"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
