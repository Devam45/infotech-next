"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { telUrl, whatsappUrl } from "@/lib/shop";

/** Tap-to-call, tap-to-WhatsApp (with a greeting) and copy-number buttons. */
export function PhoneLinks({ phone, greeting }: { phone: string; greeting: string }) {
  const { t } = useI18n();
  const c = t.admin.common;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard is a convenience; ignore failures.
    }
  }

  const chip =
    "inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={telUrl(phone)}
        className={`${chip} bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300`}
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
        {c.call}
      </a>
      <a
        href={whatsappUrl(phone, greeting)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${chip} bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {c.whatsapp}
      </a>
      <button
        type="button"
        onClick={copy}
        className={`${chip} bg-muted text-foreground hover:bg-muted/70`}
        aria-label={interpolate(c.copy, { value: phone })}
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? c.copied : phone}
      </button>
    </div>
  );
}
