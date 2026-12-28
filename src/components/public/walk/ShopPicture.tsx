"use client";

/**
 * The 3D shop behind the boards. A still picture of the lane shows first;
 * the 3D code loads once the page is idle and takes over. On a slow or
 * data-saving connection it waits for a tap, and without WebGL the picture
 * simply stays: every item is also in the lists.
 */

import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";
import { Box } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { splitWordmark } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { WIDE } from "@/lib/wide";
import { use3d } from "@/components/public/shop3d/use-3d";
import type { ShopScene } from "@/components/public/shop3d/shop-scene";
import type { LaneStill } from "./lane-still";
import type { WalkStop } from "./walk-stops";

const shown = (stop: WalkStop) => stop.items.flatMap((item, i) => (item.kind ? [i] : []));

export function ShopPicture({
  stops,
  ref,
  step,
  still,
  hour,
  gate,
  open,
  hovered,
  onPick,
  onHover,
  onReady,
}: {
  stops: WalkStop[];
  ref: Ref<ShopScene | null>;
  step: number;
  /** The picture of the lane until the 3D one is up. */
  still: LaneStill;
  /** The time in the lane: 18.5 is half past six. */
  hour: number;
  gate: boolean;
  /** The opened item: its stop (from 1) and place in the list. */
  open: { stop: number; index: number } | null;
  hovered: number | null;
  /** A thing was clicked, or (null) a stop as a whole. */
  onPick: (stop: number, index: number | null) => void;
  onHover: (stop: number | null, index: number | null) => void;
  onReady: () => void;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<ShopScene | null>(null);
  const { loading, ask, load } = use3d();
  const [live, setLive] = useState(false);
  useImperativeHandle<ShopScene | null, ShopScene | null>(ref, () => scene, [scene]);
  const calls = useLatest({ onPick, onHover, onReady });

  useEffect(() => {
    if (!loading) return;
    let gone = false;
    let made: ShopScene | null = null;
    void (async () => {
      try {
        const { buildShop } = await import("@/components/public/shop3d/shop-scene");
        if (gone || !host.current) return;
        const c = t.categories;
        made = await buildShop(host.current, {
          stops: stops.map((stop) =>
            shown(stop).map((i) => ({ kind: stop.items[i]!.kind!, label: stop.items[i]!.label })),
          ),
          timeZone: shop.time_zone,
          texts: {
            name: splitWordmark(shop.shop_name.toUpperCase()),
            boardLines: t.hero.chips,
            brands: shop.brand_partners,
            boxes: [
              c.mice!,
              c.ram!,
              c.keyboards!,
              c.cables!,
              c.speakers!,
              c.headphones!,
              c.networking!,
              c["graphics-cards"]!,
            ],
            poster: [t.walk.stops.laptops.name, t.table.laptopNote],
            certificate: t.partners.eyebrow,
          },
        });
      } catch {
        // A blocked or broken download is the same to the visitor as no WebGL.
      }
      if (gone || !made) return made?.dispose();
      made.onPick = (stop, i) =>
        calls.current.onPick(stop, i === null ? null : (shown(stops[stop - 1]!)[i] ?? null));
      made.onHover = (stop, i) =>
        calls.current.onHover(
          stop,
          stop === null || i === null ? null : (shown(stops[stop - 1]!)[i] ?? null),
        );
      made.onTags = (stop, places) => placeTags(tags, stop, places);
      await made.start();
      if (gone) return;
      setScene(made);
      setLive(true);
    })();
    return () => {
      gone = true;
      made?.dispose();
      setScene(null);
    };
    // The shop is built once; texts and stock only change with a page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // Only now can the page reach the scene through its ref.
  useEffect(() => {
    if (scene) calls.current.onReady();
  }, [scene, calls]);
  const first = useRef(true);
  useEffect(() => {
    if (!scene) return;
    scene.setHour(hour, first.current);
    first.current = false;
  }, [scene, hour]);
  useEffect(() => {
    if (scene) scene.gate = gate || step > 0;
  }, [scene, gate, step]);
  useEffect(() => {
    if (!scene) return;
    const at = (stop: number, index: number | null) => {
      if (index === null || !stops[stop - 1]) return null;
      const place = shown(stops[stop - 1]!).indexOf(index);
      return place < 0 ? null : place;
    };
    scene.focus = open && open.stop === step ? at(open.stop, open.index) : null;
    scene.hover = at(step, hovered);
  }, [scene, open, hovered, step, stops]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-stone">
      <picture>
        <source media={WIDE} srcSet={`/walk/lane-${still}-wide.webp`} />
        <img
          src={`/walk/lane-${still}-tall.webp`}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-right-top"
        />
      </picture>
      {/* No 3D (yet): the stops at least stand inside the shop. */}
      {!live && step > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/walk/counter.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div
        ref={host}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 touch-pan-y transition-opacity duration-300 [&>canvas]:block",
          !live && "opacity-0",
        )}
      />
      <div ref={tags} aria-hidden="true" className="pointer-events-none absolute inset-0">
        {live &&
          stops.map((stop, s) =>
            shown(stop).map((i) => (
              <button
                key={stop.items[i]!.id}
                type="button"
                tabIndex={-1}
                data-tag={s + 1}
                onClick={() => onPick(s + 1, i)}
                className={cn(
                  "invisible absolute left-0 top-0 max-w-56 truncate whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-bold after:absolute after:-inset-y-2.5 after:inset-x-0 narrow:max-w-40 narrow:px-2 narrow:py-0.5 narrow:text-[13px]",
                  hovered === i && step === s + 1
                    ? "z-10 bg-lamp text-coal"
                    : "bg-stone/85 text-ink",
                )}
              >
                {stop.items[i]!.label}
              </button>
            )),
          )}
      </div>
      {ask && (
        <button
          type="button"
          onClick={load}
          className="btn btn-paper absolute left-1/2 top-1/3 z-10 -translate-x-1/2 wide:left-2/3"
        >
          <Box aria-hidden="true" />
          {t.walk.show3d}
        </button>
      )}
    </div>
  );
}

function useLatest<V>(value: V): RefObject<V> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** Hang the names over their things; a name that would cover another moves up a line. */
function placeTags(
  box: RefObject<HTMLDivElement | null>,
  stop: number,
  places: { x: number; y: number; show: boolean }[],
) {
  const all = box.current?.children;
  if (!all) return;
  const row: { left: number; right: number; y: number }[] = [];
  let i = 0;
  for (const el of all as Iterable<HTMLElement> & HTMLCollection) {
    const tag = el as HTMLElement;
    const place = tag.dataset.tag === String(stop) ? places[i++] : undefined;
    const show = Boolean(place?.show);
    tag.style.visibility = show ? "visible" : "hidden";
    tag.style.pointerEvents = show ? "auto" : "none";
    if (!place || !show) continue;
    const half = tag.offsetWidth / 2 + 3;
    const width = box.current!.clientWidth;
    const x = Math.min(width - half - 4, Math.max(half + 4, place.x));
    let y = place.y;
    while (row.some((r) => r.left < x + half && r.right > x - half && Math.abs(r.y - y) < 28))
      y -= 30;
    row.push({ left: x - half, right: x + half, y });
    tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
}
