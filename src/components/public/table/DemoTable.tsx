"use client";

/**
 * The shop's demo table: four open, switched-on laptops in CSS 3D, each
 * screen one part of the shop, each with a spec tag on its security
 * cable. The laptop in focus is at full brightness, its light on the
 * table and on the wall, its tag swinging; the rest idle dimmed.
 *
 * - Wide screens with motion allowed: all four stand in an arc; the table
 *   is pinned and scrolling walks along it, the camera drifting and the
 *   focus moving unit to unit. Pointing at a unit lights it too.
 * - Phones, no script, or reduced motion: a row you swipe; the unit in
 *   the middle is in focus.
 *
 * Every word on the screens and tags is real text, every unit a real link.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate, publicPriceLabel } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { SpecCable } from "./Fixtures";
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
  const [walk, setWalk] = useState(false);
  // Pointing at a unit lights it too, without moving the page.
  const [pointed, setPointed] = useState<number | null>(null);
  const last = units.length - 1;

  // Wide screen + motion allowed → the pinned walk.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setWalk(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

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

  // The walk: scroll position → camera drift, arc, and the unit in focus.
  useEffect(() => {
    if (!walk) return;
    let frame = 0;
    const units = unitRefs.current;
    const place = () => {
      frame = 0;
      const box = outer.current;
      const row = track.current;
      if (!box || !row) return;
      const rect = box.getBoundingClientRect();
      const travel = Math.max(rect.height - window.innerHeight, 1);
      const pos = Math.min(Math.max(-rect.top / travel, 0), 1) * last;
      row.style.transform = `translate3d(${(last / 2 - pos) * 7}vw, 0, 0)`;
      units.forEach((el, i) => {
        if (!el) return;
        const off = i - pos;
        el.style.setProperty("--ry", `${off * -11}deg`);
        el.style.setProperty("--tz", `${Math.max(40 - Math.abs(off) * 90, -140)}px`);
      });
      setFocus(Math.round(pos));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const row = track.current;
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      row?.style.removeProperty("transform");
      units.forEach((el) => {
        el?.style.removeProperty("--ry");
        el?.style.removeProperty("--tz");
      });
    };
  }, [walk, last]);

  // The swipe row: the unit nearest the middle is in focus.
  useEffect(() => {
    if (walk) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setFocus(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: track.current, threshold: 0.6 },
    );
    unitRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [walk]);

  const wall = units[focus]?.hue ?? units[0]!.hue;

  return (
    <div ref={outer} className={cn("relative", walk && "h-[160vh]")}>
      <div
        className={cn(
          WALL[wall],
          "relative isolate overflow-hidden",
          walk && "sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col",
        )}
      >
        <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">{intro}</div>

        <div className="relative mt-8 flex-1 lg:mt-2">
          {/* The laminate table runs under the units' feet, full width. */}
          <div aria-hidden="true" className="table-top absolute inset-x-0 bottom-0 h-[46%] min-h-44" />
          <div
            ref={track}
            className={cn(
              "relative flex gap-6 [perspective:1800px] lg:gap-[2.5vw]",
              walk
                ? "h-full items-end justify-center pb-10 will-change-transform"
                : "snap-x snap-mandatory overflow-x-auto px-[11vw] pb-28 pt-4 sm:px-[27vw] sm:pb-12 [scrollbar-width:none]",
            )}
            aria-label={t.table.label}
          >
            {units.map((unit, i) => {
              const awake = focus === i || pointed === i;
              const display = interpolate(t.table.display, { n: i + 1 });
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
                  className={cn(
                    "relative shrink-0 snap-center [transform-style:preserve-3d] [transform:rotateY(var(--ry,0deg))_translateZ(var(--tz,0px))]",
                    walk ? "w-[21vw] max-w-[22rem]" : "w-[78vw] sm:w-[46vw]",
                  )}
                  style={HUE_VARS[unit.hue]}
                >
                  {/* The screen's light on the wall behind it, brightest for the unit in focus. */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute -inset-x-[40%] -top-[45%] bottom-[10%] -z-10 rounded-full blur-3xl transition-opacity duration-700 [background:radial-gradient(closest-side,color-mix(in_srgb,var(--hue-a)_55%,transparent),transparent)]",
                      awake ? "opacity-50 dark:opacity-80" : "opacity-0",
                    )}
                  />
                  <Link href={unit.href} className="block" aria-label={`${display}: ${unit.title}`}>
                    <DemoLaptop
                      hue={unit.hue}
                      awake={awake}
                      title={unit.title}
                      description={unit.description}
                      sticker={stickers.length ? stickers[i % stickers.length] : undefined}
                    />
                  </Link>

                  {/* The security cable, from the lock slot to the tag's hole. */}
                  <div className="relative mt-1 pl-3 pt-7">
                    <SpecCable />
                    <div
                      data-awake={awake}
                      className="spec-tag surface relative w-[min(15.5rem,64%)] rounded-xl px-4 pb-3 pt-6 text-left"
                    >
                      <span aria-hidden="true" className="tabular absolute right-3 top-2.5 text-[13px] font-semibold text-ink-soft">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="mt-0.5 font-display text-lg font-bold leading-tight text-ink">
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
                </div>
              );
            })}
          </div>
        </div>

        <p className="pointer-events-none absolute bottom-5 right-4 text-[13px] font-medium text-ink-soft sm:right-6 lg:right-8">
          {walk ? t.table.hintScroll : t.table.hintSwipe}
        </p>
      </div>
    </div>
  );
}
