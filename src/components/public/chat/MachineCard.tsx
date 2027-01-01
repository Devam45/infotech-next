"use client";

/**
 * The machine of the repair the chat is about, opened at that part in 3D.
 * Another part can be tapped; from here the repair goes to the owner on
 * WhatsApp, is booked in the chat, or opens large on its own page. Only the
 * newest one in the chat is a live 3D picture; earlier ones are a line.
 */

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronLeft, MessageCircle, Wrench } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { splitLocalePath } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import type { RepairRef } from "@/ports/ILanguageDetector";
import { useShop } from "@/components/providers/ShopProvider";
import { RepairPicture } from "@/components/public/repairs/RepairPicture";
import { REPAIR_STEPS } from "@/components/public/repairs/repair-steps";
import type { RepairScene } from "@/components/public/shop3d/repair-scene";
import { whatsappUrl } from "@/lib/shop";
import { useChatController } from "./ChatProvider";

export function MachineCard({
  repair,
  live,
  question,
  withPhoto,
  onAsk,
}: {
  repair: Partial<RepairRef> | undefined;
  live: boolean;
  /** What the customer wrote, for the owner. */
  question: string;
  /** That message came with a photo, which WhatsApp can't be handed. */
  withPhoto: boolean;
  onAsk: (text: string) => void;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { machines, closeChat } = useChatController();
  const path = splitLocalePath(usePathname() ?? "/").path;
  const scene = useRef<RepairScene | null>(null);
  const [tapped, setTapped] = useState<number | null>(null);
  const noLens = useCallback(() => {}, []);

  const machine = machines.find((m) => m.device === repair?.device);
  const asked = repair?.job ?? -1;
  const job = tapped ?? asked;
  const title = machine?.jobs[job];
  if (!machine || !title) return null;

  const { device } = machine;
  const steps = REPAIR_STEPS[device];
  const page = `/repairs/${device}`;
  const what = `${machine.name}: ${title}`;
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;
  const openPage = () => {
    // Already there: the router ignores a new "#job-…" on the same page.
    if (path === page) window.location.hash = `job-${job}`;
    closeChat();
  };

  if (!live)
    return (
      <Link
        href={`${page}#job-${job}`}
        onClick={openPage}
        className="flex min-h-11 items-center gap-2.5 rounded-lg pr-3 text-[15px] text-ink-soft hover:text-ink"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a small ready-made still */}
        <img src={`/walk/${device}.webp`} alt="" className="h-9 w-9 object-contain" />
        {what}
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </Link>
    );

  return (
    <section aria-label={what} className="surface w-full overflow-hidden">
      <div className="relative isolate h-60 overflow-hidden bg-glow">
        <RepairPicture
          alone
          device={device}
          step={steps.findIndex((s) => s.job === job)}
          cover={false}
          scene={scene}
          onPick={(step) => step !== null && setTapped(steps[step]!.job)}
          onLens={noLens}
        />
      </div>
      <div className="p-4">
        {job !== asked && (
          <button
            type="button"
            onClick={() => setTapped(null)}
            className="link -ml-1 -mt-2 text-[15px] text-aqua"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            {interpolate(t.chat.machine.backTo, { repair: machine.jobs[asked]! })}
          </button>
        )}
        <h3 className="font-display text-lg leading-tight">{what}</h3>
        <p className="mt-1 text-[15px] leading-snug text-ink-soft">{t.chat.machine.tap}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href={whatsappUrl(
              shop.phone_mobile,
              [`${machine.whatsapp}${title}`, question].filter(Boolean).join("\n\n"),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-main min-h-11 px-3 text-[15px]"
          >
            <MessageCircle aria-hidden="true" />
            {interpolate(t.chat.machine.send, { owner })}
          </a>
          <button
            type="button"
            onClick={() => onAsk(interpolate(t.chat.machine.bookMessage, { what }))}
            className="btn btn-line min-h-11 px-3 text-[15px]"
          >
            <Wrench aria-hidden="true" />
            {t.chat.machine.book}
          </button>
        </div>
        {withPhoto && (
          <p className="mt-2 text-[13px] leading-snug text-ink-soft">{t.chat.machine.addPhoto}</p>
        )}
        <Link
          href={`${page}#job-${job}`}
          onClick={openPage}
          className="link -mb-2 mt-1 text-[15px] text-aqua"
        >
          {t.chat.machine.large}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
