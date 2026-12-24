"use client";

/**
 * The home page's first screens: walk up to the shop, in through the gate,
 * and along its four corners. A board at each stop lists what stands there;
 * clicking a thing, in the list or in the 3D shop, opens it in place with
 * everything you can do about it. The bar below always has the way back,
 * the stops and the way on, and the opened thing is in the address, so the
 * phone's Back button closes it and a link can be shared.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { computeOpenStatus } from "@/core/domain/opening-hours";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { StoryBar } from "@/components/public/StoryBar";
import { Magnetic } from "@/components/public/ui/Magnetic";
import { SquashSwitch } from "@/components/public/ui/SquashSwitch";
import { isStill, useStory } from "@/components/public/use-story";
import { whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import type { ShopScene } from "@/components/public/shop3d/shop-scene";
import { ItemBoard } from "./ItemBoard";
import { ShopPicture } from "./ShopPicture";
import type { WalkItem, WalkStop } from "./walk-stops";

const PARAM = "see";

function address(id: string | null): string {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(PARAM, id);
  else url.searchParams.delete(PARAM);
  return url.pathname + url.search;
}

const PANEL =
  "relative scroll-mt-[calc(var(--stage)-1rem)] narrow:min-h-[calc(100svh-var(--stage)-var(--head))] wide:-scroll-mt-4 wide:min-h-[125svh]";
/** On wide screens the board stays in view while its stop does. */
const PLACE =
  "mx-auto max-w-[84rem] px-3 pb-8 pt-3 wide:sticky wide:top-[calc(var(--head)+var(--gap))] wide:px-6 wide:pb-28 wide:pt-0 lg:px-8";
const BOARD =
  "board pointer-events-auto p-4 [perspective:900px] sm:p-6 wide:max-h-[calc(100svh-var(--head)-2*var(--gap))] wide:w-[min(31rem,44vw)] wide:overflow-y-auto lg:p-7";

export function ShopWalk({ stops }: { stops: WalkStop[] }) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [see, setSee] = useState<string | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  // null: no 3D picture yet (or none on this phone), so no gate to open
  const [gate, setGate] = useState<boolean | null>(null);
  /** Whether closing can simply go back in the browser's history. */
  const pushed = useRef(false);
  const scene = useRef<ShopScene | null>(null);

  const { root, step, go } = useStory((at, lead) => {
    // In the lane you walk up as you scroll; inside, from stop to stop.
    if (scene.current) scene.current.goal = at === 0 ? lead * 0.55 : at;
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

  // The gate stands open during shop hours, and opens for anyone who comes in.
  const openGate = useCallback(() => {
    const { open: isOpen } = computeOpenStatus(
      shop.weekly_hours,
      new Date(),
      shop.time_zone,
      SHOP_CLOSURE,
    );
    setTimeout(() => setGate(isOpen), isStill() ? 0 : 900);
  }, [shop.weekly_hours, shop.time_zone]);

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
      className="relative bg-[rgb(var(--f-coal))] [--gap:clamp(0.5rem,3svh,3rem)] [--stage:40svh]"
    >
      <div
        data-stage
        className="sticky top-[var(--head)] z-10 h-[var(--stage)] wide:z-0 wide:h-[calc(100svh-var(--head))]"
      >
        <ShopPicture
          ref={scene}
          stops={stops}
          step={step}
          gate={gate ?? false}
          open={open}
          hovered={hovered}
          onPick={(stop, index) =>
            index === null ? go(stop) : show(stops[stop - 1]!.items[index]!, stop)
          }
          onHover={(stop, index) => setHovered(stop === step ? index : null)}
          onReady={openGate}
        />
      </div>

      <div className="pointer-events-none relative wide:-mt-[calc(100svh-var(--head))]">
        <div data-panel className={PANEL}>
          <div className={PLACE}>
            <div className={cn(BOARD, "hang-in")}>
              <h1 className="font-display text-[clamp(1.9rem,min(1.3rem+2.9vw,6.2svh),3.6rem)]">
                {interpolate(t.hero.title, vars)}
              </h1>
              <div className="mt-4 flex flex-wrap gap-2.5 narrow:gap-2 narrow:[&_.btn]:gap-1.5 narrow:[&_.btn]:px-3 narrow:[&_.btn]:text-[15px]">
                <Magnetic>
                  <button type="button" onClick={() => go(1)} className="btn btn-main">
                    {t.walk.comeIn}
                    <ArrowRight aria-hidden="true" />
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
                <button type="button" onClick={() => openChat()} className="btn btn-line">
                  <Sparkles aria-hidden="true" />
                  {t.common.askAi}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <OpenNowBadge className="bg-sheet" />
                <span
                  className="flex items-center gap-3 font-bold"
                  style={{ visibility: gate === null ? "hidden" : undefined }}
                >
                  <span aria-hidden="true">{t.walk.gate}</span>
                  <SquashSwitch checked={gate ?? false} onChange={setGate} label={t.walk.gate} />
                </span>
              </div>
              <p className="mt-4 max-w-[46ch]">{interpolate(t.hero.subtitle, vars)}</p>
              <button type="button" onClick={() => go(stops.length + 1)} className="link mt-2">
                {t.walk.ourStock}
              </button>
            </div>
          </div>
        </div>

        {stops.map((stop, s) => {
          const words = t.walk.stops[stop.key];
          const here = open?.stop === s + 1 ? stop.items[open.index] : undefined;
          const more = {
            laptops: { href: "/inventory", label: t.hero.browse },
            repairs: { href: "/repairs", label: t.story.all },
            printers: { href: "/repairs/printer", label: t.story.howItWorks },
            cctv: { href: "/repairs/cctv", label: t.story.howItWorks },
          }[stop.key];
          return (
            <div key={stop.key} id={`walk-${stop.key}`} data-panel className={PANEL}>
              <div className={PLACE}>
                <div className={cn(BOARD, step === s + 1 && "hang-in")}>
                  {here ? (
                    <ItemBoard
                      item={here}
                      position={open!.index}
                      total={stop.items.length}
                      stopName={words.name}
                      onBack={close}
                      onStep={stepItem}
                    />
                  ) : (
                    <>
                      <h2 className="font-display text-[clamp(1.9rem,1.2rem+2.1vw,2.9rem)]">
                        {words.title}
                      </h2>
                      <p className="mt-2.5 max-w-[44ch]">
                        {stop.items.length ? words.body : t.walk.empty}
                      </p>
                      <ul className="mt-3 divide-y-2 divide-sheet">
                        {stop.items.map((item, i) => (
                          <li key={item.id}>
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
                                "-mx-2 flex min-h-[3.25rem] items-center justify-between gap-3 rounded-xl px-2 py-1.5 transition-colors",
                                hovered === i && step === s + 1 && "bg-sheet",
                              )}
                            >
                              <span className="min-w-0">
                                <span className="block font-bold leading-snug">{item.name}</span>
                                {item.product && item.body && (
                                  <span className="block truncate text-[15px] leading-snug text-ink-soft">
                                    {item.body}
                                  </span>
                                )}
                              </span>
                              <ArrowRight
                                className="h-5 w-5 shrink-0 text-aqua"
                                aria-hidden="true"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <Link href={more.href} className="link mt-1 text-aqua">
                        {more.label}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <StoryBar
        label={t.walk.label}
        places={[
          { key: "outside", label: t.walk.outside },
          ...stops.map((stop) => ({ key: stop.key, label: t.walk.stops[stop.key].name })),
        ]}
        step={step}
        go={go}
        // Beside the board, never over it.
        className="wide:pl-[calc(max(0px,(100vw-84rem)/2)+min(31rem,44vw)+2.5rem)]"
      />
    </section>
  );
}
