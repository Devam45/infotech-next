"use client";

/**
 * Language switcher: en / हि / म as a segmented control. Each option is a
 * full 44px target; the choice is stored in a cookie by a server action
 * and the page re-renders in that language.
 */

import { useTransition } from "react";
import { useRouter } from "next/navigation";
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
      aria-busy={pending}
      className={cn(
        "inline-flex rounded-full border border-line/70 bg-paper/70 p-1",
        pending && "opacity-60",
        className,
      )}
    >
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
            "h-9 min-w-9 rounded-full px-2 text-sm font-semibold transition-colors",
            l === locale ? "bg-ink text-paper" : "text-ink-soft hover:bg-sheet hover:text-ink",
          )}
        >
          <span aria-hidden="true">{LOCALE_META[l].short}</span>
          <span className="sr-only">{LOCALE_META[l].nativeName}</span>
        </button>
      ))}
    </div>
  );
}
