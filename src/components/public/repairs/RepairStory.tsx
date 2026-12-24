"use client";

/**
 * The top of every repair page: the machine in 3D, opened up one repair at
 * a time as you scroll. It lives in the repairs layout, so changing machine
 * keeps the picture and only swaps what stands in it. The machines and the
 * way back to all repairs stay in view at the top, the steps at the bottom.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  MessageCircle,
  Phone,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { DeviceType } from "@/core/domain/Ticket";
import { splitLocalePath } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { StoryBar } from "@/components/public/StoryBar";
import { Magnetic } from "@/components/public/ui/Magnetic";
import { PillTabs } from "@/components/public/ui/PillTabs";
import { useStory } from "@/components/public/use-story";
import type { RepairScene } from "@/components/public/shop3d/repair-scene";
import { telUrl, whatsappUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { RepairPicture } from "./RepairPicture";
import { INTRO_GROUND, REPAIR_STEPS } from "./repair-steps";

export interface StoryMachine {
  device: DeviceType;
  name: string;
  title: string;
  intro: string;
  whatsapp: string;
  jobs: ReadonlyArray<{ title: string; body: string }>;
}

const PANEL =
  "relative scroll-mt-[calc(var(--stage)+var(--tabs))] px-4 pb-10 pt-6 sm:px-6 wide:-scroll-mt-4 wide:min-h-[125svh] wide:p-0 narrow:min-h-[calc(100svh-var(--stage)-var(--tabs)-var(--head)-4.5rem)]";
const PLACE =
  "mx-auto max-w-[84rem] wide:sticky wide:top-[calc(var(--head)+var(--tabs)+clamp(0.25rem,12svh-3rem,6rem))] wide:px-6 wide:pb-28 lg:px-8";
const TEXT =
  "pointer-events-auto wide:max-h-[calc(100svh-var(--head)-var(--tabs)-0.5rem)] wide:w-[min(30rem,38vw)] wide:overflow-y-auto wide:p-1.5";
const BIG = "text-balance font-display text-[clamp(1.9rem,min(1.3rem+3.6vw,7.4svh),4.6rem)]";
/** Painted straight on the page's colour, whichever that is just now. */
const SOLID = "btn bg-[var(--ink)] text-[var(--ground)] [--focus:var(--ink)]";
const LINE = "btn shadow-[inset_0_0_0_2px_var(--ink)] [--focus:var(--ink)]";

export function RepairStory({
  index,
  machines,
}: {
  index: { title: string; intro: string };
  machines: StoryMachine[];
}) {
  const { t } = useI18n();
  const shop = useShop();
  const router = useRouter();
  const { openChat } = useChatController();
  const last = splitLocalePath(usePathname()).path.split("/")[2];
  const machine = machines.find((m) => m.device === last);
  const [preview, setPreview] = useState<DeviceType>("laptop");
  const [hovered, setHovered] = useState<number | null>(null);
  const device = machine?.device ?? preview;
  const steps = REPAIR_STEPS[device];

  const tag = useRef<HTMLSpanElement>(null);
  const scene = useRef<RepairScene | null>(null);
  const { root, step, go } = useStory((at, lead) => {
    if (scene.current) scene.current.opening = at === 0 && machine ? lead : 0;
  });
  const at = machine ? Math.min(step, steps.length) - 1 : -1;
  const ground = steps[at]?.ground ?? INTRO_GROUND;
  const ink = steps[at]?.ink ?? "#ffffff";

  // Every machine starts whole, at the top, unless the link names one of its
  // repairs. The router itself brings the part under the picture into view.
  const before = useRef(last);
  useEffect(() => {
    const target = machine && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    else {
      const below = root.current?.nextElementSibling?.getBoundingClientRect().top ?? -1;
      const skipped = below >= 0 && below < window.innerHeight / 4;
      if (skipped || before.current !== last) window.scrollTo({ top: 0, behavior: "instant" });
    }
    before.current = last;
  }, [machine, last, root]);

  const book = (message: string) => (
    <a
      href={whatsappUrl(shop.phone_mobile, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={SOLID}
    >
      <MessageCircle aria-hidden="true" />
      {machine && message !== machine.whatsapp ? t.story.book : t.common.whatsappUs}
    </a>
  );

  return (
    <section
      ref={root}
      aria-label={t.story.label}
      style={{ "--ground": ground, "--ink": ink } as CSSProperties}
      className="relative bg-[var(--ground)] text-[var(--ink)] transition-[background-color,color] duration-500 [--stage:38svh] [--tabs:4rem]"
    >
      <nav
        aria-label={t.story.machines}
        className="sticky top-[var(--head)] z-30 bg-[var(--ground)] transition-[background-color] duration-500 wide:pointer-events-none wide:bg-transparent"
      >
        <div className="mx-auto flex h-[var(--tabs)] max-w-[84rem] items-center gap-2 px-3 wide:px-6 lg:px-8 [&>*]:pointer-events-auto">
          <Link
            href="/repairs"
            aria-label={t.story.all}
            aria-current={machine ? undefined : "page"}
            className="knob shrink-0 bg-[var(--ink)] text-[var(--ground)] [--focus:var(--ink)] sm:flex sm:w-auto sm:items-center sm:gap-1.5 sm:pl-3 sm:pr-5"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            <span className="hidden font-bold sm:inline">{t.story.all}</span>
          </Link>
          <PillTabs
            label={t.story.machines}
            items={machines.map((m) => ({
              key: m.device,
              label: t.gallery.device[m.device],
              href: `/repairs/${m.device}`,
            }))}
            value={machine?.device ?? null}
            className="min-w-0"
            tabClassName="px-3 text-[15px] font-bold sm:px-4 sm:text-base"
          />
        </div>
      </nav>

      <div
        data-stage
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          tag.current?.style.setProperty(
            "transform",
            `translate(min(${e.clientX - box.left + 16}px, ${box.width}px - 100% - 8px), ${e.clientY - box.top - 36}px)`,
          );
        }}
        className="sticky top-[calc(var(--head)+var(--tabs))] z-10 h-[var(--stage)] overflow-hidden bg-[var(--ground)] transition-[background-color] duration-500 wide:top-[var(--head)] wide:z-0 wide:-mt-[var(--tabs)] wide:h-[calc(100svh-var(--head))]"
      >
        <RepairPicture
          device={device}
          step={at}
          scene={scene}
          onPick={(to) => {
            if (machine) go(to + 1);
            else router.push(`/repairs/${device}#job-${steps[to]!.job}`);
          }}
          onHover={setHovered}
        />
        {/* The name of the repair, by the pointer. */}
        <span
          ref={tag}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-sm font-bold text-coal shadow-lift transition-opacity duration-150",
            hovered === null && "opacity-0",
          )}
        >
          {hovered !== null &&
            machines.find((m) => m.device === device)!.jobs[steps[hovered]?.job ?? 0]?.title}
        </span>
      </div>

      <div className="pointer-events-none relative wide:-mt-[calc(100svh-var(--head)-var(--tabs))]">
        {machine ? (
          <div data-panel data-on={at < 0} className={PANEL}>
            <div className={PLACE}>
              <div className={TEXT}>
                <h1 className={BIG}>{machine.title}</h1>
                <p className="mt-4 max-w-[46ch] text-lg">{machine.intro}</p>
                <div className="mt-6 flex flex-wrap gap-2.5 narrow:mt-5 narrow:gap-2 narrow:[&_.btn]:gap-1.5 narrow:[&_.btn]:px-3 narrow:[&_.btn]:text-[15px]">
                  <Magnetic>
                    <button type="button" onClick={() => go(1)} className={SOLID}>
                      {t.story.open}
                      <ArrowDown aria-hidden="true" />
                    </button>
                  </Magnetic>
                  <a
                    href={whatsappUrl(shop.phone_mobile, machine.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-wa"
                  >
                    <MessageCircle aria-hidden="true" />
                    {t.common.whatsapp}
                  </a>
                  <a href={telUrl(shop.phone_mobile)} className={LINE}>
                    <Phone aria-hidden="true" />
                    {t.fab.call}
                  </a>
                </div>
                <p className="mt-5 text-base">{t.story.hint}</p>
              </div>
            </div>
          </div>
        ) : (
          <div
            data-panel
            className={cn(PANEL, "narrow:pb-28 wide:!min-h-[calc(100svh-var(--head)-var(--tabs))]")}
          >
            <div className={cn(PLACE, "wide:!pb-4")}>
              <div className={TEXT}>
                <h1 className={BIG}>{index.title}</h1>
                <p className="mt-4 max-w-[46ch] text-lg">{index.intro}</p>
                <ul className="mt-5 grid gap-2">
                  {machines.map((m) => (
                    <li key={m.device}>
                      <Link
                        href={`/repairs/${m.device}`}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setPreview(m.device)}
                        onFocus={() => setPreview(m.device)}
                        className={cn(
                          "group flex min-h-14 items-center justify-between gap-4 rounded-2xl px-4 font-display text-2xl transition-colors [--focus:var(--ink)]",
                          m.device === preview ? "bg-warm text-coal" : "bg-white/15",
                        )}
                      >
                        {m.name}
                        <ArrowRight
                          className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {machine &&
          steps.map(({ job: j }, i) => {
            const job = machine.jobs[j]!;
            return (
              <div key={j} id={`job-${j}`} data-panel data-on={at === i} className={PANEL}>
                <div className={PLACE}>
                  <div
                    className={cn(
                      TEXT,
                      "transition-opacity duration-300 wide:data-[off=true]:opacity-0",
                    )}
                    data-off={at !== i}
                  >
                    <h2 className={BIG}>{job.title}</h2>
                    <p className="mt-5 max-w-[42ch] text-lg lg:mt-9 lg:text-xl">{job.body}</p>
                    <div className="mt-6 flex flex-wrap gap-2.5">
                      {book(`${machine.whatsapp}${job.title}`)}
                      <button
                        type="button"
                        onClick={() =>
                          openChat(
                            interpolate(t.walk.askAbout, { what: `${machine.name}: ${job.title}` }),
                          )
                        }
                        className={LINE}
                      >
                        <Sparkles aria-hidden="true" />
                        {t.common.askAi}
                      </button>
                      <button
                        type="button"
                        onClick={() => scene.current?.replay()}
                        className={LINE}
                      >
                        <RotateCcw aria-hidden="true" />
                        {t.story.again}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {machine && (
        <StoryBar
          label={t.story.label}
          places={[
            { key: "whole", label: t.story.whole },
            ...steps.map(({ job }) => ({ key: String(job), label: machine.jobs[job]!.title })),
          ]}
          step={step}
          go={go}
          className="[@media(max-height:560px)]:wide:pl-[42vw]"
        />
      )}
    </section>
  );
}
