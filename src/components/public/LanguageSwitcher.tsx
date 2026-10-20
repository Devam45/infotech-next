"use client";

/**
 * Language switcher — stores the choice in a cookie via a server action,
 * then refreshes the route so server components re-render in the new
 * language. The same component is used in the admin header.
 */

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages, Loader2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { setLocaleAction } from "@/i18n/actions";
import { isTrackedPath } from "@/components/analytics/click-tracking";
import { track } from "@/components/analytics/track";
import { LOCALES, LOCALE_META } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t.language.change}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-white/80 p-0.5 text-xs backdrop-blur-sm dark:border-slate-700 dark:bg-slate-800/80",
        className,
      )}
    >
      {pending ? (
        <Loader2 className="mx-1.5 h-3.5 w-3.5 animate-spin text-slate-400" aria-hidden="true" />
      ) : (
        <Languages className="mx-1.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      )}
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={LOCALE_META[l].tag}
          aria-pressed={l === locale}
          title={LOCALE_META[l].nativeName}
          disabled={pending}
          onClick={() => {
            if (l === locale) return;
            if (isTrackedPath(window.location.pathname)) {
              track("language_switched", { surface: "header", properties: { from: locale, to: l } });
            }
            startTransition(async () => {
              await setLocaleAction(l);
              router.refresh();
            });
          }}
          className={cn(
            "min-w-[28px] rounded-full px-2 py-1 font-semibold transition-colors",
            l === locale
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700",
          )}
        >
          <span aria-hidden="true">{LOCALE_META[l].short}</span>
          <span className="sr-only">{LOCALE_META[l].nativeName}</span>
        </button>
      ))}
    </div>
  );
}
