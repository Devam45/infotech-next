"use client";

/**
 * The home page's first screens: walk up to the shop as it looks right now,
 * in through the gate, and along its four corners. Each stop names what
 * stands there; clicking a thing, its name or the thing itself, opens it in
 * place with everything you can do about it. The bar below always has the way
 * back, the stops and the way on, and the opened thing is in the address, so
 * the phone's Back button closes it and a link can be shared. The lane has a
 * clock: it shows the shop's real time until you slide it, the light follows,
 * and the gate keeps the shop's hours.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { computeOpenStatus, isOpenAtTime, zonedNow } from "@/core/domain/opening-hours";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { StoryBar } from "@/components/public/StoryBar";
import { Magnetic } from "@/components/public/ui/Magnetic";
import { isStill, useStory } from "@/components/public/use-story";
import { whatsappUrl } from "@/lib/shop";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { cn } from "@/lib/utils";
import type { ShopScene } from "@/components/public/shop3d/shop-scene";
import { ItemBoard } from "./ItemBoard";
import { LaneClock } from "./LaneClock";
import { laneStill } from "./lane-still";
import { ShopPicture } from "./ShopPicture";
import type { WalkItem, WalkStop } from "./walk-stops";

const PARAM = "see";

function address(id: string | null): string {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(PARAM, id);
  else url.searchParams.delete(PARAM);
  return url.pathname + url.search;
}

/** The words of one stop, over the lower left of the picture. */
function Caption({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "absolute bottom-0 left-0 w-full max-w-[42rem] pb-4 transition-[opacity,transform,visibility] duration-300 ease-pop wide:w-[52vw] wide:pb-7",
        shown ? "[&_:is(a,button)]:pointer-events-auto" : "invisible translate-y-4 opacity-0",
      )}
    >
      {children}
    </div>
  );
}

const BIG = "font-display text-[clamp(2rem,min(1.1rem+3.6vw,9svh),4.5rem)] leading-[1.02]";

export function ShopWalk({
  stops,
  now,
}: {
  stops: WalkStop[];
  /** The time at the shop when the page was made, in minutes since midnight. */
  now: number;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [see, setSee] = useState<string | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  // null: no 3D picture yet (or none on this phone), so no gate to open
  const [gate, setGate] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [minutes, setMinutes] = useState(now);
  /** The lane shows the real time until the visitor slides the clock. */
  const [live, setLive] = useState(true);
  /** Whether closing can simply go back in the browser's history. */
  const pushed = useRef(false);
  const scene = useRef<ShopScene | null>(null);
  /** Where the camera should be; the picture may only arrive after the visitor has moved. */
  const goal = useRef(0);

  const { root, step, go } = useStory((at, lead) => {
    // In the lane you walk up as you scroll; inside, from stop to stop.
    goal.current = at === 0 ? lead * 0.55 : at;
    if (scene.current) scene.current.goal = goal.current;
  });

  const open = useMemo(() => {
    for (const [s, stop] of stops.entries()) {
      const index = stop.items.findIndex((item) => item.id === see);
      if (index >= 0) return { stop: s + 1, index };
    }
    return null;
  }, [stops, see]);

  useEffect(() => {
    const read = () => new URLSearchParams(window.location.search).get(PARAM);
    const back = () => {
      pushed.current = false;
      setSee(read());
    };
    setSee(read());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // A shared link opens its thing at once; the first render only knows it after reading the address.
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current || !open) return;
    arrived.current = true;
    go(open.stop, true);
  }, [open, go]);

  // The gate keeps the shop's hours, and opens for anyone who comes in.
  const { weekly_hours, time_zone } = shop;
  const inHours = live
    ? computeOpenStatus(weekly_hours, new Date(), time_zone, SHOP_CLOSURE).open
    : isOpenAtTime(weekly_hours, zonedNow(new Date(), time_zone).weekday, minutes);
  useEffect(() => {
    if (ready) setGate(inHours);
  }, [ready, inHours]);
  const onReady = useCallback(() => {
    if (scene.current) scene.current.goal = goal.current;
    setTimeout(() => setReady(true), isStill() ? 0 : 900);
  }, []);

  useEffect(() => {
    if (!live) return;
    const tick = () => setMinutes(zonedNow(new Date(), time_zone).minutes);
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [live, time_zone]);

  const show = useCallback(
    (item: WalkItem, stop: number) => {
      arrived.current = true;
      if (pushed.current || see) window.history.replaceState(null, "", address(item.id));
      else {
        window.history.pushState(null, "", address(item.id));
        pushed.current = true;
      }
      setSee(item.id);
      setHovered(null);
      go(stop);
    },
    [see, go],
  );

  const close = useCallback(() => {
    if (!see) return;
    const id = see;
    if (pushed.current) window.history.back();
    else {
      window.history.replaceState(null, "", address(null));
      setSee(null);
    }
    // Back on the row you came from, once the list is there again.
    setTimeout(
      () =>
        root.current
          ?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`)
          ?.focus({ preventScroll: true }),
      80,
    );
  }, [see, root]);

  const stepItem = (by: 1 | -1) => {
    if (!open) return;
    const { items } = stops[open.stop - 1]!;
    show(items[(open.index + by + items.length) % items.length]!, open.stop);
  };

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") close();
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (open && open.stop === step) stepItem(by);
    else go(Math.max(0, step + by));
  }

  const bright = step > 0 || ["day", "golden"].includes(laneStill(minutes));
  const vars = {
    locality: shop.address_locality,
    brands: shop.brand_partners.join(", "),
  };

  return (
    // The keys only add to what the buttons inside already do.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <section
      ref={root}
      aria-label={t.walk.label}
      onKeyDown={onKeyDown}
      className="dark relative bg-stone text-ink"
    >
      <div className="sticky top-[var(--head)] h-[calc(100svh-var(--head))] overflow-hidden">
        <ShopPicture
          ref={scene}
          stops={stops}
          step={step}
          still={laneStill(now)}
          hour={minutes / 60}
          gate={gate ?? false}
          open={open}
          hovered={hovered}
          onPick={(stop, index) =>
            index === null ? go(stop) : show(stops[stop - 1]!.items[index]!, stop)
          }
          onHover={(stop, index) => setHovered(stop === step ? index : null)}
          onReady={onReady}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-stone/95 to-transparent",
            bright ? "via-stone/75" : "via-stone/60",
          )}
        />
        {/* The shop inside and the wall by day are bright: the words need their own dark side. */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-stone/85 via-stone/55 to-transparent transition-opacity duration-300 narrow:hidden",
            (!bright || open?.stop === step) && "opacity-0",
          )}
        />

        <div className="pointer-events-none absolute inset-0 flex flex-col">
          {gate !== null && (
            <LaneClock
              minutes={minutes}
              onMinutes={(to) => {
                setLive(false);
                setMinutes(to);
              }}
              gate={gate || step > 0}
              onGate={setGate}
            />
          )}
          <div className="mx-auto flex min-h-0 w-full max-w-[84rem] flex-1 px-4 wide:px-6 lg:px-8">
            <div className="relative min-w-0 flex-1">
              <Caption shown={step === 0}>
                <h1 className={BIG}>{interpolate(t.hero.title, vars)}</h1>
                <p className="mt-3 max-w-[52ch] text-lg text-ink/85 narrow:hidden [@media(max-height:600px)]:hidden">
                  {interpolate(t.hero.subtitle, vars)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5 narrow:gap-2 narrow:[&_.btn]:flex-1 narrow:[&_.btn]:gap-1.5 narrow:[&_.btn]:whitespace-nowrap narrow:[&_.btn]:px-2.5 narrow:[&_.btn]:text-[15px]">
                  <Magnetic className="narrow:flex narrow:flex-1">
                    <button type="button" onClick={() => go(1)} className="btn btn-main">
                      {t.walk.comeIn}
                      <ArrowRight aria-hidden="true" className="narrow:hidden" />
                    </button>
                  </Magnetic>
                  <a
                    href={whatsappUrl(shop.phone_mobile, t.wa.general)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-wa"
                  >
                    <MessageCircle aria-hidden="true" />
                    {t.common.whatsapp}
                  </a>
                  <button type="button" onClick={() => openChat()} className="btn btn-wa">
                    <Sparkles className="!text-lamp" aria-hidden="true" />
                    {t.common.askAi}
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5">
                  <OpenNowBadge className="bg-transparent px-0" />
                  <button type="button" onClick={() => go(stops.length + 1)} className="link">
                    {t.walk.ourStock}
                  </button>
                </div>
              </Caption>

              {stops.map((stop, s) => {
                const words = t.walk.stops[stop.key];
                const more = {
                  laptops: { href: "/inventory", label: t.hero.browse },
                  repairs: { href: "/repairs", label: t.story.all },
                  printers: { href: "/repairs/printer", label: t.story.howItWorks },
                  cctv: { href: "/repairs/cctv", label: t.story.howItWorks },
                }[stop.key];
                return (
                  <Caption key={stop.key} shown={step === s + 1 && open?.stop !== s + 1}>
                    <h2 className={BIG}>{words.title}</h2>
                    <p className="mt-2.5 max-w-[44ch] text-lg text-ink/85 [@media(max-height:600px)]:hidden">
                      {stop.items.length ? words.body : t.walk.empty}
                    </p>
                    <ul className="mt-4 flex gap-2 [scrollbar-width:none] narrow:-mx-4 narrow:overflow-x-auto narrow:px-4 wide:flex-wrap wide:[@media(max-height:500px)]:flex-nowrap wide:[@media(max-height:500px)]:overflow-x-auto">
                      {stop.items.map((item, i) => (
                        <li key={item.id} className="shrink-0">
                          <Link
                            href={item.href}
                            prefetch={false}
                            data-row={item.id}
                            onClick={(e) => {
                              // New tab and the like still get the item's own page.
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
                              e.preventDefault();
                              show(item, s + 1);
                            }}
                            onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(i)}
                            onPointerLeave={() => setHovered(null)}
                            onFocus={() => setHovered(i)}
                            onBlur={() => setHovered(null)}
                            className={cn(
                              "flex h-12 max-w-[17rem] items-center rounded-full px-5 font-bold transition-colors duration-150",
                              hovered === i && step === s + 1
                                ? "bg-lamp text-coal"
                                : "bg-stone/85 text-ink",
                            )}
                          >
                            <span className="truncate">
                              {item.product ? item.name : item.label}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={more.href} className="link mt-1.5">
                      {more.label}
                    </Link>
                  </Caption>
                );
              })}

              {open && (
                <div
                  className={cn(
                    "board hang-in pointer-events-auto absolute bottom-2 overflow-y-auto overscroll-contain narrow:-inset-x-1 narrow:max-h-[58svh] narrow:p-4 wide:bottom-5 wide:left-0 wide:max-h-[calc(100%-2.25rem)] wide:w-[min(29rem,44vw)] wide:p-6",
                    open.stop !== step && "invisible",
                  )}
                >
                  <ItemBoard
                    item={stops[open.stop - 1]!.items[open.index]!}
                    position={open.index}
                    total={stops[open.stop - 1]!.items.length}
                    stopName={t.walk.stops[stops[open.stop - 1]!.key].name}
                    onBack={close}
                    onStep={stepItem}
                  />
                </div>
              )}
            </div>
          </div>
          <StoryBar
            label={t.walk.label}
            places={[
              { key: "outside", label: t.walk.outside },
              ...stops.map((stop) => ({ key: stop.key, label: t.walk.stops[stop.key].name })),
            ]}
            step={step}
            go={go}
          />
        </div>
      </div>

      {/* The way to scroll: one screen for each stop. */}
      <div aria-hidden="true" className="pointer-events-none -mt-[calc(100svh-var(--head))]">
        {["outside", ...stops.map((stop) => stop.key)].map((key) => (
          <div key={key} data-panel className="h-[100svh]" />
        ))}
      </div>
    </section>
  );
}
