"use client";

/**
 * What the shop does, told as a scroll story on black: three chapters
 * (buy, repair, secure). On large screens the text scrolls past while the
 * picture stays pinned and changes with the chapter in view; phones show
 * each chapter's picture above its text. Every service links on, as pills.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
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

type ServiceKey = "laptops" | "desktops" | "repairs" | "printers" | "cctv" | "networking";

const HREF: Record<ServiceKey, string> = {
  laptops: "/inventory?category=laptops",
  desktops: "/inventory?category=desktops",
  repairs: "/contact",
  printers: "/inventory?category=printers",
  cctv: "/inventory?category=cctv",
  networking: "/inventory?category=networking",
};

/** Chapters: the hero's three chip titles, each told by its lead service. */
const CHAPTERS: { lead: ServiceKey; services: ServiceKey[] }[] = [
  { lead: "laptops", services: ["laptops", "desktops"] },
  { lead: "repairs", services: ["repairs"] },
  { lead: "cctv", services: ["printers", "cctv", "networking"] },
];

function Visual({ index, alt }: { index: number; alt: string }) {
  const art: ReactNode[] = [
    <div key="0" className="relative h-full w-full">
      <IsoLaptop title="" className="float absolute left-[4%] top-[18%] w-[62%]" />
      <IsoDesktop
        title=""
        className="float absolute bottom-[8%] right-[2%] w-[48%]"
        style={{ ["--d" as string]: "800ms" }}
      />
    </div>,
    <div key="1" className="relative flex h-full w-full items-center justify-center">
      <Image
        src={SHOP_PHOTOS.repairBench.src}
        width={SHOP_PHOTOS.repairBench.width}
        height={SHOP_PHOTOS.repairBench.height}
        alt={alt}
        sizes="(min-width: 1024px) 520px, 100vw"
        className="w-[86%] rounded-[1.75rem] object-cover"
      />
      <IsoChip title="" className="float absolute -bottom-2 right-[2%] w-[38%]" />
    </div>,
    <div key="2" className="relative h-full w-full">
      <IsoCctv title="" className="float absolute right-[6%] top-[6%] w-[46%]" />
      <IsoPrinter
        title=""
        className="float absolute bottom-[10%] left-[2%] w-[44%]"
        style={{ ["--d" as string]: "600ms" }}
      />
      <IsoRouter
        title=""
        className="float absolute bottom-[4%] right-[8%] w-[36%]"
        style={{ ["--d" as string]: "1200ms" }}
      />
    </div>,
  ];
  return <>{art[index]}</>;
}

export function HomeServices() {
  const { t } = useI18n();
  const shop = useShop();
  const items = t.services.items;
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const benchAlt = interpolate(t.photos.repairBench, { shop: shop.shop_name });

  // The chapter crossing the middle of the window is the active one.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="dark bg-black text-ink">
      <div className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 lg:px-8 lg:pt-32">
        <h2 className="rise max-w-3xl font-display text-[clamp(2.5rem,1.4rem+4vw,5rem)] font-extrabold">
          {t.services.title}
        </h2>
        <p className="rise mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
          {interpolate(t.services.subtitle, { locality: shop.address_locality })}
        </p>

        <div className="grid gap-x-16 lg:grid-cols-2">
          <div>
            {CHAPTERS.map((chapter, i) => (
              <div
                key={chapter.lead}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-index={i}
                className="flex flex-col justify-center py-16 lg:min-h-[85vh] lg:py-0"
              >
                <div className="mb-8 aspect-square w-full lg:hidden">
                  <Visual index={i} alt={benchAlt} />
                </div>
                <p
                  className={cn(
                    "font-display text-[15px] font-semibold uppercase tracking-[0.18em] transition-colors duration-500",
                    active === i ? "text-gradient" : "text-ink-soft",
                  )}
                >
                  0{i + 1}
                </p>
                <h3
                  className={cn(
                    "mt-3 font-display text-[clamp(2rem,1.4rem+2.2vw,3.25rem)] font-extrabold transition-opacity duration-500",
                    active === i ? "opacity-100" : "lg:opacity-40",
                  )}
                >
                  {t.hero.chips[i]}
                </h3>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
                  {items[chapter.lead].description}
                </p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {chapter.services.map((key) => (
                    <li key={key}>
                      <Link
                        href={HREF[key]}
                        className="group inline-flex h-11 items-center gap-1 rounded-full bg-white/10 pl-4 pr-3 text-[15px] font-medium text-white transition-colors hover:bg-white/20"
                      >
                        {items[key].title}
                        <ChevronRight
                          className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* The pinned picture, large screens only. */}
          <div className="hidden lg:block">
            <div className="sticky top-[12vh] h-[76vh]">
              <div
                aria-hidden="true"
                className="bg-gradient-brand absolute inset-[18%] rounded-full opacity-40 blur-[100px]"
              />
              {CHAPTERS.map((chapter, i) => (
                <div
                  key={chapter.lead}
                  className={cn(
                    "absolute inset-0 transition-[opacity,transform] duration-700 ease-out",
                    active === i
                      ? "scale-100 opacity-100"
                      : "pointer-events-none scale-95 opacity-0",
                  )}
                  aria-hidden={active !== i}
                >
                  <Visual index={i} alt={benchAlt} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
