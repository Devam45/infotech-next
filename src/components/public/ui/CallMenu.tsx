"use client";

/** Both phone numbers and WhatsApp, in a menu that grows out of the phone button. */

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { telUrl, whatsappUrl } from "@/lib/shop";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";

const ROW =
  "flex min-h-12 items-center justify-between gap-4 rounded-md px-3 py-1.5 font-bold hover:bg-sheet";

export function CallMenu() {
  const { t } = useI18n();
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={t.nav.callMenu}
        aria-expanded={open}
        aria-controls="call-menu"
        onClick={() => setOpen((o) => !o)}
        className="knob bg-brand text-brand-ink"
      >
        <Phone className="h-5 w-5" aria-hidden="true" />
      </button>
      <div
        id="call-menu"
        data-open={open}
        className="menu absolute right-0 top-[calc(100%+0.75rem)] w-72 origin-[calc(100%-1.4rem)_-0.75rem] rounded-lg border border-line bg-paper p-2 text-ink shadow-lift"
      >
        <a href={telUrl(shop.phone_mobile)} className={ROW} onClick={() => setOpen(false)}>
          <span className="tabular">{formatIndianPhoneForDisplay(shop.phone_mobile)}</span>
          <span className="text-sm font-normal text-ink-soft">{t.nav.mainNumber}</span>
        </a>
        {shop.phone_landline && (
          <a href={telUrl(shop.phone_landline)} className={ROW} onClick={() => setOpen(false)}>
            <span className="tabular">{formatIndianPhoneForDisplay(shop.phone_landline)}</span>
            <span className="text-sm font-normal text-ink-soft">{t.nav.secondNumber}</span>
          </a>
        )}
        <a
          href={whatsappUrl(shop.phone_mobile, t.wa.general)}
          target="_blank"
          rel="noopener noreferrer"
          className={ROW}
          onClick={() => setOpen(false)}
        >
          {t.common.whatsapp}
          <MessageCircle className="h-5 w-5 text-ok" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
