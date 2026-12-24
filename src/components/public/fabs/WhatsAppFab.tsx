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
      className="btn btn-wa min-h-12 shadow-lift"
    >
      <MessageCircle aria-hidden="true" />
      {t.fab.whatsappTooltip}
    </a>
  );
}
