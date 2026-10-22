"use client";

/**
 * Error boundary for route segments. Shows a localized, friendly message
 * (never the raw error) with retry and WhatsApp options. The digest lets
 * the owner match a customer report to server logs.
 */

import { useEffect } from "react";
import { motion } from "framer-motion";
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
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-16 text-center">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-w-md flex-col items-center"
      >
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {t.errors.errorTitle}
        </h1>
        <p className="mt-4 text-base text-ink-soft">{t.errors.errorBody}</p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 bg-brand px-6 py-3 text-sm font-semibold text-brand-ink transition-transform"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t.errors.tryAgain}
          </button>
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.error)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-paper px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-line hover:text-ok"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t.common.whatsappUs}
          </a>
        </div>
        {error.digest && (
          <p className="mt-8 text-[13px] text-ink-soft">
            {interpolate(t.errors.errorRef, { ref: error.digest })}
          </p>
        )}
      </motion.div>
    </div>
  );
}
