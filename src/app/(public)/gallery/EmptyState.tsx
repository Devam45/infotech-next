"use client";

import Image from "next/image";
import { PAINTS } from "@/components/public/PhotoPlate";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";

export function EmptyState({ isFiltered }: { isFiltered: boolean }) {
  const { t } = useI18n();
  const { openChat } = useChatController();

  return (
    <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h2 className="font-display text-[clamp(2rem,1.4rem+2.4vw,3.25rem)]">
          {isFiltered ? t.gallery.emptyFilteredTitle : t.gallery.emptyTitle}
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg">
          {isFiltered ? t.gallery.emptyFilteredBody : t.gallery.emptyBody}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {isFiltered && (
            <Link href="/gallery" className="btn btn-main">
              {t.gallery.seeAll}
            </Link>
          )}
          <Link href="/repairs" className={isFiltered ? "btn btn-line" : "btn btn-main"}>
            {t.story.howItWorks}
            <ArrowRight aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => openChat(t.gallery.askRepairPrompt)}
            className="btn btn-line"
          >
            <Sparkles aria-hidden="true" />
            {t.gallery.askRepair}
          </button>
        </div>
      </div>
      {/* The machines you can watch being opened up instead, on the repair pages. */}
      <ul className="grid grid-cols-2 gap-3">
        {(["laptop", "desktop", "printer", "cctv"] as const).map((device, i) => (
          <li key={device}>
            <Link
              href={`/repairs/${device}`}
              style={PAINTS[i]}
              className="group block overflow-hidden rounded-3xl p-4 font-display text-2xl"
            >
              <Image
                src={`/walk/${device}.webp`}
                alt=""
                width={390}
                height={320}
                className="w-full transition-transform duration-300 ease-out group-hover:scale-105"
              />
              {t.gallery.device[device]}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
