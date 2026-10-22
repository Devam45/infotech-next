"use client";

/** Floating WhatsApp button (tablet/desktop), in WhatsApp's own dark green. */

import { MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";

export function WhatsAppFab() {
  const { t } = useI18n();
  const shop = useShop();

  return (
    <a
      href={whatsappUrl(shop.phone_mobile, t.wa.general)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.fab.whatsapp}
      className="inline-flex h-12 items-center gap-2 rounded-full bg-wa px-5 text-[15px] font-semibold text-white shadow-lift transition-[background-color,transform] duration-150 hover:bg-wa/90 active:translate-y-px"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {t.fab.whatsappTooltip}
    </a>
  );
}
