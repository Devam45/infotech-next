"use client";

/**
 * The close of a page: a blue wall under a string of marigolds, one line,
 * and the ways to take it up — WhatsApp, the assistant, or a third action
 * passed by the page.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { whatsappUrl } from "@/lib/shop";
import { Magnetic } from "./ui/Magnetic";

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
  const thirdClass = "btn btn-line";

  return (
    <section className="field-sky relative overflow-hidden">
      <div aria-hidden="true" className="toran absolute inset-x-0 top-0" />
      <div className="mx-auto max-w-[84rem] px-4 pb-20 pt-44 sm:px-6 lg:px-8 lg:pb-28 lg:pt-52">
        <h2 className="painted-light max-w-4xl font-display text-[clamp(2.5rem,1.4rem+4vw,5rem)]">
          {title}
        </h2>
        <p className="mt-5 max-w-xl text-lg sm:text-xl">{body}</p>

        <div className="mt-9 flex flex-wrap gap-3">
          <Magnetic className="max-sm:w-full">
            <a
              href={whatsappUrl(shop.phone_mobile, whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-paper max-sm:w-full"
            >
              <MessageCircle aria-hidden="true" />
              {whatsappLabel}
            </a>
          </Magnetic>
          <button
            type="button"
            onClick={() => openChat()}
            className="btn bg-warm text-[#3a0a1c] max-sm:w-full"
          >
            <Sparkles aria-hidden="true" />
            {t.common.askAi}
          </button>
          {third.external || third.href.startsWith("tel:") ? (
            <a href={third.href} className={`${thirdClass} max-sm:w-full`}>
              {third.icon}
              {third.label}
            </a>
          ) : (
            <Link href={third.href} className={`${thirdClass} max-sm:w-full`}>
              {third.icon}
              {third.label}
            </Link>
          )}
        </div>
        {note && <p className="mt-6">{note}</p>}
      </div>
    </section>
  );
}
