"use client";

/**
 * The close of a page, the way a product page ends: a large centred
 * headline, one line under it, and the ways to take it up as pills —
 * WhatsApp, ask the assistant, or a third action passed by the page.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { whatsappUrl } from "@/lib/shop";

const PILL =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[17px] font-medium transition-colors";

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
  const thirdClass = `${PILL} text-brand hover:underline`;

  return (
    <section className="wall-mint px-4 py-28 text-center sm:px-6 lg:py-36">
      <div className="rise mx-auto max-w-3xl">
        <h2 className="font-display text-[clamp(2.4rem,1.4rem+3.6vw,4.5rem)] font-extrabold text-ink">
          {title}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
          {body}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <a
            href={whatsappUrl(shop.phone_mobile, whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${PILL} bg-wa text-white hover:bg-wa/90`}
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {whatsappLabel}
          </a>
          <button
            type="button"
            onClick={() => openChat()}
            className={`${PILL} bg-ink text-paper hover:bg-ink/85`}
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
        </div>
        {note && <p className="mt-6 text-[15px] text-ink-soft">{note}</p>}
      </div>
    </section>
  );
}
