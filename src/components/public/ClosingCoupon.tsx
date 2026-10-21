"use client";

/**
 * The close of a page: a clip-out coupon in the shop's blue — notched edges
 * (tablet and up), a perforation between the offer and the ways to take it
 * up: WhatsApp, ask the assistant, or a third action passed by the page.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { whatsappUrl } from "@/lib/shop";

const ACTION =
  "inline-flex h-12 w-full items-center gap-2.5 px-5 text-[15px] font-semibold transition-[background-color,transform] duration-150 active:translate-y-px";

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
  const thirdClass = `${ACTION} bg-ink text-paper hover:bg-ink/85`;

  return (
    <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="coupon rise grid bg-brand text-brand-ink md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-between gap-6 p-8 sm:p-12">
          <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] font-bold">
            {title}
          </h2>
          <p className="max-w-md text-lg opacity-90">{body}</p>
        </div>

        <div className="flex flex-col justify-center gap-2.5 border-t-4 border-dotted border-brand-ink/35 p-8 sm:p-12 md:border-l-4 md:border-t-0">
          <a
            href={whatsappUrl(shop.phone_mobile, whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${ACTION} bg-wa text-white hover:bg-wa/90`}
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {whatsappLabel}
          </a>
          <button
            type="button"
            onClick={() => openChat()}
            className={`${ACTION} bg-paper text-ink hover:bg-paper/90`}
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
          {note && <p className="mt-2 text-[15px] opacity-90">{note}</p>}
        </div>
      </div>
    </section>
  );
}
