"use client";

/**
 * Language switcher: en / हि / म with a gliding pill. Each option is a
 * full 44px target; the choice is stored in a cookie by a server action.
 * Public pages then open at their address in that language (/hi/…); admin
 * pages have one address and re-render.
 */

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { setLocaleAction } from "@/i18n/actions";
import { isTrackedPath } from "@/components/analytics/click-tracking";
import { track } from "@/components/analytics/track";
import { LOCALES, LOCALE_META, localePath, splitLocalePath, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { PillTabs } from "./ui/PillTabs";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(l: Locale) {
    if (l === locale) return;
    const { pathname, search } = window.location;
    const isPublic = isTrackedPath(pathname);
    if (isPublic) {
      track("language_switched", { surface: "header", properties: { from: locale, to: l } });
    }
    startTransition(async () => {
      await setLocaleAction(l);
      // A full load: header and footer are kept between pages in the browser,
      // so Back would otherwise mix two languages.
      if (isPublic) {
        window.location.assign(localePath(l, splitLocalePath(pathname).path) + search);
      } else router.refresh();
    });
  }

  return (
    <PillTabs
      label={t.language.change}
      items={LOCALES.map((l) => ({
        key: l,
        label: LOCALE_META[l].short,
        name: LOCALE_META[l].nativeName,
        lang: LOCALE_META[l].tag,
      }))}
      value={locale}
      onChange={(l) => change(l as Locale)}
      disabled={pending}
      className={cn("shrink-0", pending && "opacity-60", className)}
      tabClassName="h-9 min-w-10 px-2.5 text-[15px] font-bold"
    />
  );
}
