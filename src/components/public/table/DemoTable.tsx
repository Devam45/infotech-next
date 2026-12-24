"use client";

/**
 * The shop's demo table: four open, switched-on laptops in CSS 3D, each
 * screen one part of the shop, each with its spec tag below. The laptop
 * in focus is at full brightness, its light on the table and on the wall;
 * the rest idle dimmed.
 *
 * - Wide screens: all four stand in a row; pointing at a unit lights it.
 *   The page scrolls normally (a pinned scroll scene made scrolling past
 *   the table feel stuck).
 * - Phones: a row you swipe; the unit in the middle is in focus.
 *
 * Every word on the screens and tags is real text, every unit a real link.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { DemoLaptop, HUE_VARS, WALL, type Hue } from "./DemoLaptop";

export type { Hue };
export type TableStock = { count: number; min: number | null; max: number | null };

export type TableUnit = {
  key: string;
  hue: Hue;
  href: string;
  title: string;
  description: string;
  /** Real stock for a category; absent for services (repairs). */
  stock?: TableStock;
  /** The tag's fact when there is no stock to count (services, empty categories). */
  note: string;
};

export function DemoTable({
  units,
  intro,
  stickers,
}: {
  units: TableUnit[];
  intro: ReactNode;
  /** Dealer brands, one stuck on each unit's palm rest. */
  stickers: string[];
}) {
  const { t, locale } = useI18n();
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const unitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [focus, setFocus] = useState(0);
  // Pointing at a unit lights it too, without moving the page.
  const [pointed, setPointed] = useState<number | null>(null);

  // While the table is on screen, the floating buttons step aside: the
  // first viewport already holds WhatsApp and the Ask field.
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const root = document.documentElement;
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) root.dataset.tableInView = "";
      else delete root.dataset.tableInView;
    });
    io.observe(el);
    return () => {
      io.disconnect();
      delete root.dataset.tableInView;
    };
  }, []);

  // The swipe row: the unit nearest the middle is in focus. Wide screens
  // show the whole row, so the first unit stays lit until one is pointed at.
  useEffect(() => {
    const row = track.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (!row || row.scrollWidth <= row.clientWidth) return;
        for (const e of entries) {
          if (e.isIntersecting) setFocus(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: row, threshold: 0.6 },
    );
    unitRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const lit = pointed ?? focus;
  const wall = units[lit]?.hue ?? units[0]!.hue;

  return (
    <div ref={outer} className={cn(WALL[wall], "relative isolate overflow-hidden")}>
      <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">{intro}</div>

      <div className="relative mt-8 lg:mt-10">
        {/* The laminate table runs under the units' feet, full width. */}
        <div aria-hidden="true" className="table-top absolute inset-x-0 bottom-0 h-[46%] min-h-44" />
        <div
          ref={track}
          className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto px-[11vw] pb-16 pt-4 [perspective:1800px] [scrollbar-width:none] sm:px-[27vw] sm:pb-12 lg:grid lg:grid-cols-4 lg:gap-[2.5vw] lg:overflow-visible lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pb-14"
          aria-label={t.table.label}
        >
          {units.map((unit, i) => {
            const awake = lit === i;
            const stocked = unit.stock && unit.stock.count > 0 ? unit.stock : null;
            return (
              <div
                key={unit.key}
                ref={(el) => {
                  unitRefs.current[i] = el;
                }}
                data-index={i}
                onPointerEnter={(e) => e.pointerType !== "touch" && setPointed(i)}
                onPointerLeave={() => setPointed(null)}
                className="relative w-[78vw] shrink-0 snap-center sm:w-[46vw] lg:w-auto"
                style={HUE_VARS[unit.hue]}
              >
                {/* The screen's light on the wall behind it, brightest for the unit in focus (wide screens: a big blur is costly on phones). */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -inset-x-[40%] -top-[45%] bottom-[10%] -z-10 hidden rounded-full blur-3xl transition-opacity duration-700 [background:radial-gradient(closest-side,color-mix(in_srgb,var(--hue-a)_55%,transparent),transparent)] lg:block",
                    awake ? "opacity-50 dark:opacity-80" : "opacity-0",
                  )}
                />
                <Link href={unit.href} className="block">
                  <DemoLaptop
                    hue={unit.hue}
                    awake={awake}
                    title={unit.title}
                    description={unit.description}
                    sticker={stickers.length ? stickers[i % stickers.length] : undefined}
                  />
                </Link>

                <div className="surface relative mt-4 w-[min(15.5rem,72%)] rounded-xl px-4 pb-3 pt-4 text-left">
                  <span aria-hidden="true" className="tabular absolute right-3 top-2.5 text-[13px] font-semibold text-ink-soft">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="mt-0.5 pr-6 font-display text-lg font-bold leading-tight text-ink">
                    {unit.title}
                  </p>
                  <p className="tabular mt-1 text-[15px] leading-snug text-ink">
                    {stocked ? (
                      <>
                        {interpolate(t.table.inStock, { count: stocked.count })}
                        <br />
                        <span className="whitespace-nowrap font-semibold">
                          {publicPriceLabel(stocked.min, stocked.max, locale, {
                            onRequest: t.common.priceOnRequest,
                            approx: t.common.approxPrice,
                          })}
                        </span>
                      </>
                    ) : (
                      unit.note
                    )}
                  </p>
                  <Link
                    href={unit.href}
                    tabIndex={-1}
                    className="mt-2 inline-flex min-h-9 items-center gap-0.5 text-[15px] font-semibold text-brand hover:underline"
                  >
                    {t.table.open}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="pointer-events-none absolute bottom-5 right-4 text-[13px] font-medium text-ink-soft sm:right-6 lg:hidden">
        {t.table.hintSwipe}
      </p>
    </div>
  );
}
