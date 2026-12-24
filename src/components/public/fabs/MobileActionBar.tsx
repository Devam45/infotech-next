"use client";

/**
 * Phone-only floating dock: the three ways customers actually reach the
 * shop — call, WhatsApp, ask the assistant — in the thumb zone. It replaces
 * floating buttons on phones; the layout reserves its height, so it never
 * covers the end of a page, and it slides away while a 3D story (which has
 * its own buttons along the bottom) is on screen.
 */

import { MessageCircle, Phone, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { telUrl, whatsappUrl } from "@/lib/shop";

const ITEM =
  "flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.1rem] text-[13px] font-bold transition-transform duration-150 active:scale-[0.97]";

export function MobileActionBar() {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();

  return (
    <nav
      aria-label={t.fab.actionsLabel}
      data-analytics-surface="fab"
      className="field-coal fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex gap-1.5 rounded-3xl p-1.5 shadow-lift transition-transform duration-300 md:hidden [[data-story-in-view]_&]:invisible [[data-story-in-view]_&]:translate-y-[150%]"
    >
      <a href={telUrl(shop.phone_mobile)} className={`${ITEM} bg-white/15`}>
        <Phone className="h-5 w-5" aria-hidden="true" />
        {t.fab.call}
      </a>
      <a
        href={whatsappUrl(shop.phone_mobile, t.wa.general)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${ITEM} bg-wa text-coal`}
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        {t.common.whatsapp}
      </a>
      <button
        type="button"
        onClick={() => openChat(undefined, { surface: "fab" })}
        className={`${ITEM} bg-warm text-coal`}
      >
        <Sparkles className="h-5 w-5" aria-hidden="true" />
        {t.common.askAi}
      </button>
    </nav>
  );
}
