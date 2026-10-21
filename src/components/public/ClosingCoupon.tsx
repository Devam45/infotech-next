"use client";

/**
 * The close of a page: a rounded gradient panel with the offer on the left
 * and the ways to take it up on the right — WhatsApp, ask the assistant,
 * or a third action passed by the page — with 3D devices floating behind.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { IsoCctv, IsoLaptop } from "@/components/public/three-d/IsoDevices";
import { whatsappUrl } from "@/lib/shop";

const ACTION =
  "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-5 text-[15px] font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]";

export function ClosingCoupon({
  title,
  body,
  note,
  whatsappMessage,
  whatsappLabel,
  third,
}: {
  title: string;
  body: string;
  note?: string;
  whatsappMessage: string;
  whatsappLabel: string;
  /** The third way in: a page link (e.g. visit, browse) or a call link. */
  third: { href: string; label: string; icon: ReactNode; external?: boolean };
}) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const thirdClass = `${ACTION} border border-white/30 bg-white/10 text-white hover:bg-white/20`;

  return (
    <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="bg-gradient-brand rise relative isolate grid overflow-hidden rounded-[2rem] text-white shadow-lift md:grid-cols-[1.2fr_1fr]">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-1/3 -z-10 h-80 w-80 rounded-full bg-cyan-300/25 blur-3xl"
        />
        <IsoLaptop
          title=""
          className="float absolute -bottom-6 -left-6 -z-10 w-48 opacity-25 sm:w-64"
        />
        <IsoCctv title="" className="float absolute right-6 top-6 -z-10 w-24 opacity-30" />

        <div className="flex flex-col justify-center gap-5 p-8 sm:p-12">
          <h2 className="font-display text-[clamp(2.1rem,1.5rem+2.4vw,3.5rem)] font-extrabold">
            {title}
          </h2>
          <p className="max-w-md text-lg text-white/85">{body}</p>
        </div>

        <div className="flex flex-col justify-center gap-3 p-8 pt-0 sm:p-12 md:pl-0">
          <a
            href={whatsappUrl(shop.phone_mobile, whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${ACTION} bg-wa text-white shadow-soft`}
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {whatsappLabel}
          </a>
          <button
            type="button"
            onClick={() => openChat()}
            className={`${ACTION} bg-white text-[#1e3a8a] shadow-soft`}
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            {t.common.askAi}
          </button>
          {third.external || third.href.startsWith("tel:") ? (
            <a href={third.href} className={thirdClass}>
              {third.icon}
              {third.label}
            </a>
          ) : (
            <Link href={third.href} className={thirdClass}>
              {third.icon}
              {third.label}
            </Link>
          )}
          {note && <p className="mt-1 text-center text-[15px] text-white/85">{note}</p>}
        </div>
      </div>
    </section>
  );
}
