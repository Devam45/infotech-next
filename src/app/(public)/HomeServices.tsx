"use client";

/**
 * What the shop does: six cards that tilt in 3D toward the pointer, each
 * with its device drawn in isometric 3D on a soft tinted stage, linking to
 * the stock or the shop. The repair bench photo sits beside the heading.
 */

import Image from "next/image";
import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { Tilt } from "@/components/public/three-d/Tilt";
import {
  IsoCctv,
  IsoChip,
  IsoDesktop,
  IsoLaptop,
  IsoPrinter,
  IsoRouter,
} from "@/components/public/three-d/IsoDevices";
import { SHOP_PHOTOS } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Device = ComponentType<{ title: string; className?: string }>;

const SERVICES: { key: string; href: string; Device: Device; tint: string }[] = [
  { key: "laptops", href: "/inventory?category=laptops", Device: IsoLaptop, tint: "from-brand/15" },
  {
    key: "desktops",
    href: "/inventory?category=desktops",
    Device: IsoDesktop,
    tint: "from-iris/15",
  },
  { key: "repairs", href: "/contact", Device: IsoChip, tint: "from-aqua/20" },
  {
    key: "printers",
    href: "/inventory?category=printers",
    Device: IsoPrinter,
    tint: "from-iris/15",
  },
  { key: "cctv", href: "/inventory?category=cctv", Device: IsoCctv, tint: "from-aqua/20" },
  {
    key: "networking",
    href: "/inventory?category=networking",
    Device: IsoRouter,
    tint: "from-brand/15",
  },
];

export function HomeServices() {
  const { t } = useI18n();
  const shop = useShop();
  const items = t.services.items as Record<string, { title: string; description: string }>;

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="rise">
          <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] font-extrabold text-ink">
            {t.services.title}
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            {interpolate(t.services.subtitle, { locality: shop.address_locality })}
          </p>
        </div>
        <Image
          src={SHOP_PHOTOS.repairBench.src}
          width={SHOP_PHOTOS.repairBench.width}
          height={SHOP_PHOTOS.repairBench.height}
          alt={interpolate(t.photos.repairBench, { shop: shop.shop_name })}
          sizes="(min-width: 1024px) 600px, 100vw"
          className="rise aspect-[16/9] w-full rounded-3xl object-cover shadow-lift"
        />
      </div>

      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map(({ key, href, Device, tint }) => {
          const item = items[key];
          return (
            <li key={key} className="rise">
              <Tilt className="rounded-3xl">
                <Link
                  href={href}
                  className="surface group flex h-full flex-col overflow-hidden rounded-3xl transition-shadow duration-300 hover:shadow-lift"
                >
                  <div
                    className={cn(
                      "relative flex h-48 items-center justify-center bg-gradient-to-br to-transparent",
                      tint,
                    )}
                  >
                    <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60" />
                    <Device
                      title=""
                      className="relative h-36 w-auto transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 items-start justify-between gap-4 p-6">
                    <div>
                      <h3 className="font-display text-2xl font-bold text-ink">{item.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                        {item.description}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sheet text-ink transition-colors duration-300 group-hover:bg-brand group-hover:text-brand-ink"
                    >
                      <ArrowUpRight className="h-5 w-5" />
                    </span>
                  </div>
                </Link>
              </Tilt>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
