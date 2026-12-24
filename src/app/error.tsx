"use client";

/**
 * Error boundary for route segments. Shows a localized, friendly message
 * (never the raw error) with retry and WhatsApp options. The digest lets
 * the owner match a customer report to server logs.
 */

import { useEffect } from "react";
import { MessageCircle, RefreshCw } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RouteError({ error, reset }: Props) {
  const { t } = useI18n();
  const shop = useShop();

  useEffect(() => {
    console.error("[RouteError]", error);
  }, [error]);

  return (
    <div className="field-maroon grid min-h-[calc(100svh-var(--head))] place-items-center px-4 py-16">
      <div className="board enter max-w-2xl p-7 sm:p-12">
        <h1 className="painted font-display text-[clamp(2.2rem,1.4rem+3vw,3.75rem)]">
          {t.errors.errorTitle}
        </h1>
        <p className="mt-5 text-lg">{t.errors.errorBody}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-main">
            <RefreshCw aria-hidden="true" />
            {t.errors.tryAgain}
          </button>
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.error)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-wa"
          >
            <MessageCircle aria-hidden="true" />
            {t.common.whatsappUs}
          </a>
        </div>
        {error.digest && (
          <p className="mt-7 text-[15px] text-ink-soft">
            {interpolate(t.errors.errorRef, { ref: error.digest })}
          </p>
        )}
      </div>
    </div>
  );
}
