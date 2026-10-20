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
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          {t.errors.errorTitle}
        </h1>
        <p className="mt-4 text-base text-slate-600 dark:text-slate-400">{t.errors.errorBody}</p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-transform hover:scale-[1.02] dark:bg-brand-light dark:text-slate-900"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t.errors.tryAgain}
          </button>
          <a
            href={whatsappUrl(shop.phone_mobile, t.wa.error)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:border-emerald-500/40 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t.common.whatsappUs}
          </a>
        </div>
        {error.digest && (
          <p className="mt-8 text-xs text-slate-500">
            {interpolate(t.errors.errorRef, { ref: error.digest })}
          </p>
        )}
      </motion.div>
    </div>
  );
}
