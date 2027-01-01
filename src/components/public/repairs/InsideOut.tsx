"use client";

/**
 * A machine, inside out. Closed, it stands before "Sold here."; a round lens
 * follows the pointer and shows its insides, and "Fixed here." behind them.
 * Taking the cover off opens the machine and the list of its repairs; each
 * repair shows itself on the machine, with everything you can do about it.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronLeft,
  LayoutGrid,
  MessageCircle,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { DeviceType } from "@/core/domain/Ticket";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { PhotoPick } from "@/components/public/chat/PhotoPick";
import type { Lens, RepairScene } from "@/components/public/shop3d/repair-scene";
import { useStoryInView } from "@/components/public/story-in-view";
import { PillTabs } from "@/components/public/ui/PillTabs";
import { SquashSwitch } from "@/components/public/ui/SquashSwitch";
import { whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { RepairPicture } from "./RepairPicture";
import { REPAIR_STEPS } from "./repair-steps";

export interface StoryMachine {
  device: DeviceType;
  name: string;
  title: string;
  intro: string;
  whatsapp: string;
  jobs: ReadonlyArray<{ title: string; body: string }>;
}

/** What is open: nothing (the cover is on), the list, or one repair. */
export type Opened = null | "list" | number;

/** Letters that take up room: marks above and below a Devanagari letter do not. */
const letters = (text: string) => text.replace(/\p{Mn}/gu, "").length;

const WORD =
  "absolute inset-0 select-none font-display font-extrabold leading-[0.9] tracking-[-0.05em] wide:text-[length:min(calc(var(--wide)*1vw),32svh)] narrow:px-4 narrow:pt-[5rem] narrow:text-[length:min(calc(var(--tall)*1vw),17svh)]";

/** Until the lens finds a part to name. */
const HIDDEN = { opacity: 0 };

/** The two huge words behind the machine: the machine stands between them. */
function Words({ text }: { text: string }) {
  const [first, ...rest] = text.split(" ");
  return (
    <div className="mx-auto max-w-[84rem] wide:flex wide:h-[72%] wide:items-center wide:justify-between wide:px-6 lg:px-8">
      <span className="block">{first}</span>
      <span className="block">{rest.join(" ")}</span>
    </div>
  );
}

export function InsideOut({
  machines,
  chosen,
  onDevice,
  opened,
  onOpened,
  lead,
  className,
}: {
  machines: StoryMachine[];
  /** Null on the page of all repairs: the first machine stands there, none is chosen. */
  chosen: DeviceType | null;
  /** Change the machine in place; without it the names are links to its page. */
  onDevice?: (device: DeviceType) => void;
  opened: Opened;
  onOpened: (next: Opened) => void;
  lead: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat, photos } = useChatController();
  const machine = machines.find((m) => m.device === chosen) ?? machines[0]!;
  const { device } = machine;
  const steps = REPAIR_STEPS[device];
  const off = opened !== null;
  const job = typeof opened === "number" ? machine.jobs[opened] : undefined;

  const root = useRef<HTMLElement>(null);
  const scene = useRef<RepairScene | null>(null);
  const inside = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [under, setUnder] = useState<number | null>(null);
  useStoryInView(root);

  // With every picture: the circle of the page behind, its rim and its name.
  const onLens = useCallback(({ x, y, r, step }: Lens) => {
    inside.current!.style.clipPath = `circle(${r}px at ${x}px ${y}px)`;
    ring.current!.style.transform = `translate(${x - r}px, ${y - r}px)`;
    ring.current!.style.width = ring.current!.style.height = `${2 * r}px`;
    const width = root.current!.clientWidth;
    const left = Math.min(x + r * 0.72, width - tag.current!.offsetWidth - 8);
    tag.current!.style.transform = `translate(${left}px, ${y + r * 0.76}px)`;
    tag.current!.style.opacity = step === null ? "0" : "1";
    if (step !== null) setUnder(step);
  }, []);

  const pickStep = (step: number | null) => onOpened(step === null ? "list" : steps[step]!.job);
  const move = (by: 1 | -1) =>
    onOpened(((opened as number) + by + machine.jobs.length) % machine.jobs.length);

  // The panel says what opened to a screen reader, and gives the keyboard its place.
  const was = useRef(opened);
  useEffect(() => {
    if (was.current === opened) return;
    const from = was.current;
    was.current = opened;
    if (opened === "list" && typeof from === "number")
      panel.current
        ?.querySelector<HTMLElement>(`[data-job="${from}"]`)
        ?.focus({ preventScroll: true });
    else if (opened !== null) heading.current?.focus({ preventScroll: true });
    else root.current?.querySelector<HTMLElement>("[role=switch]")?.focus({ preventScroll: true });
  }, [opened]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && off) onOpened(job ? "list" : null);
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by || !job || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    move(by);
  }

  // As large as the longest of the four words allows: two beside the machine
  // on wide screens, two above it on phones.
  const longest = Math.max(...`${t.story.sold} ${t.story.fixed}`.split(" ").map(letters));
  const fit = { "--wide": 57 / longest, "--tall": 114 / longest } as CSSProperties;

  return (
    // The keys only add to what the buttons inside already do.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <section
      ref={root}
      aria-label={t.story.label}
      onKeyDown={onKeyDown}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" && !e.buttons) return;
        const box = e.currentTarget.getBoundingClientRect();
        scene.current?.aim({ x: e.clientX - box.left, y: e.clientY - box.top });
      }}
      onPointerLeave={() => scene.current?.aim(null)}
      style={fit}
      className={cn(
        "relative isolate h-[calc(100svh-var(--head))] overflow-hidden bg-mist [--side:min(30rem,42vw)] narrow:min-h-[33rem] wide:min-h-[30rem]",
        className,
      )}
    >
      <div aria-hidden="true" className={WORD}>
        <Words text={t.story.sold} />
      </div>
      {/* Without the 3D picture nothing moves the circle: the inside then simply covers all. */}
      <div
        ref={inside}
        aria-hidden="true"
        className={cn("absolute inset-0 bg-glow text-coal", !off && "[clip-path:circle(0px)]")}
      >
        <div
          className={cn(
            WORD,
            "origin-left transition-transform duration-500 ease-pop wide:pr-0",
            off &&
              "narrow:origin-[1rem_5rem] narrow:scale-[0.8] wide:origin-center wide:-translate-x-[calc(var(--side)/2)] wide:scale-[0.62]",
          )}
        >
          <Words text={t.story.fixed} />
        </div>
      </div>

      <RepairPicture
        device={device}
        step={job ? steps.findIndex((s) => s.job === opened) : -1}
        cover={!off}
        scene={scene}
        onPick={pickStep}
        onLens={onLens}
      />
      <div
        ref={ring}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-full border-2 border-ink dark:border-lamp"
      />
      <div
        ref={tag}
        style={HIDDEN}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-md bg-coal px-3 py-1.5 text-[15px] font-bold text-white transition-opacity duration-150 dark:bg-lamp dark:text-coal",
          off && "invisible",
        )}
      >
        {under !== null && machine.jobs[steps[under]?.job ?? 0]?.title}
      </div>

      <div
        inert={off}
        className={cn(
          "pointer-events-none absolute inset-x-0 transition-[opacity,visibility] duration-200 narrow:bottom-[5.25rem] narrow:px-4 wide:bottom-[6.25rem]",
          off && "invisible opacity-0",
        )}
      >
        <div className="mx-auto max-w-[84rem] wide:px-6 lg:px-8">
          <div className="pointer-events-auto wide:w-[min(24rem,40vw)]">{lead}</div>
        </div>
      </div>

      {/* The machines stay in reach whatever is open; on phones at the top, clear of the list. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 z-10 transition-[padding] duration-300 narrow:top-3 narrow:px-3 wide:bottom-5",
          off && "wide:pr-[var(--side)]",
        )}
      >
        <nav
          aria-label={t.story.machines}
          className="mx-auto flex max-w-[84rem] items-center justify-between gap-3 wide:px-6 lg:px-8 [&>*]:pointer-events-auto"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/repairs"
              aria-label={t.story.all}
              title={t.story.all}
              aria-current={chosen ? undefined : "page"}
              className={cn(
                "flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-xl px-3 font-bold transition-colors duration-150",
                chosen ? "bg-paper" : "bg-brand text-brand-ink",
              )}
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              <span className="hidden xl:inline">{t.story.all}</span>
            </Link>
            <PillTabs
              label={t.story.machines}
              items={machines.map((m) => ({
                key: m.device,
                label: t.gallery.device[m.device],
                href: onDevice ? undefined : `/repairs/${m.device}`,
              }))}
              value={chosen}
              onChange={(key) => onDevice?.(key as DeviceType)}
              className="min-w-0 [&>div]:bg-paper"
              tabClassName="px-3 text-[15px] font-bold sm:px-5 sm:text-base"
            />
          </div>
          <div className="flex min-h-12 items-center gap-3 rounded-xl bg-paper pl-4 pr-2.5 font-bold narrow:hidden">
            <span aria-hidden="true" className="max-lg:hidden">
              {off ? t.story.coverBack : t.story.cover}
            </span>
            <SquashSwitch
              checked={off}
              onChange={(on) => onOpened(on ? "list" : null)}
              label={t.story.cover}
            />
          </div>
        </nav>
      </div>
      <button
        type="button"
        onClick={() => onOpened("list")}
        className={cn("btn btn-main absolute inset-x-4 bottom-4 wide:hidden", off && "invisible")}
      >
        {t.story.cover}
      </button>

      <div
        ref={panel}
        inert={!off}
        data-testid="repair-panel"
        className={cn(
          "dark invisible absolute z-20 flex flex-col overflow-y-auto overscroll-contain bg-stone text-ink transition-[transform,visibility] duration-300 ease-pop",
          "wide:inset-y-0 wide:right-0 wide:w-[var(--side)] wide:translate-x-full wide:p-8 lg:wide:p-10",
          "narrow:inset-x-0 narrow:bottom-0 narrow:max-h-[62%] narrow:translate-y-full narrow:rounded-t-2xl narrow:px-4 narrow:pb-5 narrow:pt-3",
          off && "!visible !translate-x-0 !translate-y-0",
        )}
      >
        <div className="flex min-h-11 items-center justify-between gap-2">
          {job ? (
            <button type="button" onClick={() => onOpened("list")} className="link -ml-1 text-lamp">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              {machine.name}
            </button>
          ) : (
            <button type="button" onClick={() => onOpened(null)} className="link -ml-1 text-lamp">
              <X className="h-5 w-5" aria-hidden="true" />
              {t.story.coverBack}
            </button>
          )}
          {job && (
            <div className="-mr-2 flex items-center">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label={t.common.previous}
                className="knob hover:bg-sheet"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="tabular whitespace-nowrap text-[15px]">
                {interpolate(t.walk.position, {
                  n: (opened as number) + 1,
                  total: machine.jobs.length,
                })}
              </span>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label={t.common.next}
                className="knob hover:bg-sheet"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {job ? (
          <div key={opened} className="hang-in my-auto py-3">
            <h3 ref={heading} tabIndex={-1} className="t-section font-display outline-none">
              {job.title}
            </h3>
            <p className="mt-3 max-w-[40ch] text-lg text-ink-soft">{job.body}</p>
            <div className="mt-6 grid gap-2.5">
              <a
                href={whatsappUrl(shop.phone_mobile, `${machine.whatsapp}${job.title}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-main"
              >
                <MessageCircle aria-hidden="true" />
                {t.story.book}
              </a>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    openChat(
                      interpolate(t.walk.askAbout, { what: `${machine.name}: ${job.title}` }),
                    )
                  }
                  className="btn btn-line px-3"
                >
                  <Sparkles aria-hidden="true" />
                  {t.common.askAi}
                </button>
                <button
                  type="button"
                  onClick={() => scene.current?.replay()}
                  className="btn btn-line px-3"
                >
                  <RotateCcw aria-hidden="true" />
                  {t.story.again}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="my-auto py-3">
            <h3 ref={heading} tabIndex={-1} className="t-section font-display outline-none">
              {machine.name}
            </h3>
            <ul className="mt-3 divide-y divide-line wide:mt-5">
              {machine.jobs.map((one, i) => (
                <li key={one.title}>
                  <button
                    type="button"
                    data-job={i}
                    onClick={() => onOpened(i)}
                    className="group -mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left transition-colors [@media(hover:hover)]:hover:bg-sheet"
                  >
                    <span className="min-w-0">
                      <span className="block text-lg font-bold leading-snug">{one.title}</span>
                      <span className="block text-[15px] leading-snug text-ink-soft narrow:truncate [@media(max-height:760px)]:truncate">
                        {one.body}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 text-lamp transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {photos && (
              <PhotoPick
                label={t.chat.photo.send}
                onPhoto={(photo) => openChat(undefined, { photo })}
                className="btn btn-line mt-3 w-full"
              >
                <Camera aria-hidden="true" />
                {t.chat.photo.send}
              </PhotoPick>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
