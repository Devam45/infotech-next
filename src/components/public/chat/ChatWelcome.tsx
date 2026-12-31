"use client";

/**
 * The assistant before the first question: the lit counter with its
 * greeting, the four machines (tap one, then what is wrong with it), a photo
 * of the problem instead of words, and the questions people often ask.
 */

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Camera, ChevronLeft } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { useChatController } from "./ChatProvider";
import { PhotoPick } from "./PhotoPick";

const ROW =
  "group -mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center justify-between gap-3 rounded-lg px-3 py-2 text-left leading-snug transition-colors duration-150 [@media(hover:hover)]:hover:bg-sheet";
const ARROW = (
  <ArrowRight
    className="h-5 w-5 shrink-0 text-aqua transition-transform duration-200 group-hover:translate-x-1"
    aria-hidden="true"
  />
);

export function ChatWelcome({
  owner,
  onSend,
  onStart,
  onPhoto,
}: {
  owner: string;
  onSend: (text: string) => void;
  /** Put the start of a sentence in the box for the visitor to finish. */
  onStart: (text: string) => void;
  /** Missing while the assistant can't look at photos. */
  onPhoto?: (photo: File) => void;
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { machines } = useChatController();
  const [picked, setPicked] = useState<string | null>(null);
  const machine = machines.find((m) => m.device === picked);

  return (
    <>
      <div className="dark relative flex min-h-[17rem] flex-col justify-end overflow-hidden bg-stone text-ink [@media(max-height:640px)]:min-h-[12rem]">
        <Image
          src="/walk/counter.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 640px) 56rem, 100vw"
          className="origin-[75%_60%] scale-[1.55] object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-stone from-15% via-stone/30 via-65% to-stone/90"
        />
        <div className="relative mx-auto w-full max-w-[44rem] px-5 pb-5 pt-20">
          <p className="max-w-[16ch] font-display text-[2rem] leading-[1.05]">
            {interpolate(t.chat.greetingTitle, { shortName: shop.short_name })}
          </p>
          <p className="mt-2 max-w-[46ch] leading-snug text-ink/85">
            {interpolate(t.chat.greetingBody, { owner })}
          </p>
          <OpenNowBadge className="-mb-1 mt-1 bg-transparent px-0" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[44rem] px-5 pb-6 pt-5">
        {machine ? (
          <div key={machine.device} className="hang-in">
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="link -ml-1 -mt-2 text-aqua"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              {t.chat.otherMachine}
            </button>
            <div className="flex items-center gap-3">
              <Still device={machine.device} className="h-16 w-16 shrink-0" />
              <h2 className="t-item font-display">{t.chat.problemTitle}</h2>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {machine.jobs.map((job) => (
                <li key={job}>
                  <button
                    type="button"
                    data-track="suggestion_clicked"
                    onClick={() =>
                      onSend(interpolate(t.walk.askAbout, { what: `${machine.name}: ${job}` }))
                    }
                    className={`${ROW} font-bold`}
                  >
                    {job}
                    {ARROW}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => onStart(`${machine.name}: `)}
                  className={`${ROW} text-ink-soft`}
                >
                  {t.chat.otherProblem}
                  {ARROW}
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <>
            {machines.length > 0 && (
              <>
                <h2 className="t-item font-display">{t.chat.brokenTitle}</h2>
                <ul className="mt-3 grid grid-cols-4 gap-2">
                  {machines.map(({ device }) => (
                    <li key={device}>
                      <button
                        type="button"
                        onClick={() => setPicked(device)}
                        className="flex w-full flex-col items-center rounded-xl bg-mist px-1 pb-2.5 pt-1.5 text-[15px] font-bold transition-[background-color,transform] duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-haze"
                      >
                        <Still device={device} className="aspect-square w-full max-w-24" />
                        {t.gallery.device[device]}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {onPhoto && (
              <PhotoPick
                label={t.chat.photo.send}
                onPhoto={onPhoto}
                className="mt-2 flex items-center gap-4 rounded-xl bg-mist px-4 py-3 transition-[background-color,transform] duration-150 active:scale-[0.98] [@media(hover:hover)]:hover:bg-haze"
              >
                <Camera className="h-6 w-6 shrink-0 text-aqua" aria-hidden="true" />
                <span>
                  <span className="block font-bold leading-snug">{t.chat.photo.send}</span>
                  <span className="mt-0.5 block text-[15px] leading-snug text-ink-soft">
                    {t.chat.photo.hint}
                  </span>
                </span>
              </PhotoPick>
            )}
            <h2 className="t-item mt-7 font-display first:mt-0">{t.chat.questionsTitle}</h2>
            <ul className="mt-1.5 divide-y divide-line">
              {t.chat.suggestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    onClick={() => onSend(question)}
                    data-track="suggestion_clicked"
                    className={ROW}
                  >
                    {question}
                    {ARROW}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function Still({ device, className }: { device: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small ready-made still
    <img src={`/walk/${device}.webp`} alt="" className={`object-contain ${className}`} />
  );
}
