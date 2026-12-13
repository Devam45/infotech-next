"use client";

/**
 * Live open/closed status computed from the shop's real split hours in its
 * time zone, as a tinted pill with a pulsing dot while open. Ticks every minute.
 */

import { useEffect, useState } from "react";
import { computeOpenStatus, type OpenStatus } from "@/core/domain/opening-hours";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { formatCalendarDate, formatClock, interpolate } from "@/i18n/format";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { cn } from "@/lib/utils";

const CLOSING_SOON_MINUTES = 30;

const TONES = {
  open: { dot: "bg-ok", text: "text-ok bg-ok/10" },
  closing: {
    dot: "bg-[#a15c07] dark:bg-[#f2b25c]",
    text: "text-[#8a4f06] bg-warm/15 dark:text-[#f2b25c]",
  },
  closed: { dot: "bg-danger", text: "text-danger bg-danger/10" },
};

export function OpenNowBadge({ className }: { className?: string }) {
  const shop = useShop();
  const { t, locale } = useI18n();
  const [status, setStatus] = useState<OpenStatus | null>(null);

  useEffect(() => {
    const tick = () =>
      setStatus(computeOpenStatus(shop.weekly_hours, new Date(), shop.time_zone, SHOP_CLOSURE));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [shop.weekly_hours, shop.time_zone]);

  const base =
    "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-paper px-3.5 text-sm font-semibold";

  if (!status) {
    return <span className={cn(base, "text-ink-soft", className)}>{t.hours.checking}</span>;
  }

  const tone = !status.open
    ? "closed"
    : status.minutesUntilClose <= CLOSING_SOON_MINUTES
      ? "closing"
      : "open";

  let label: string;
  if (status.open) {
    const time = formatClock(status.closesAtMinutes, locale);
    label = interpolate(tone === "closing" ? t.hours.closingSoon : t.hours.openNow, { time });
  } else if (!status.next) {
    label = t.hours.closedNoHours;
  } else {
    const time = formatClock(status.next.opensAtMinutes, locale);
    // After a closure, the weekday alone could mean this week or next: give the date.
    const date = status.reopens
      ? formatCalendarDate(status.reopens, locale, { day: "numeric", month: "short" })
      : "";
    const template = date
      ? t.hours.closedOpensDate
      : status.next.dayOffset === 0
        ? t.hours.closedOpensToday
        : status.next.dayOffset === 1
          ? t.hours.closedOpensTomorrow
          : t.hours.closedOpensDay;
    label = interpolate(template, { time, date, day: t.days[status.next.weekday] });
  }

  return (
    <span role="status" className={cn(base, TONES[tone].text, className)}>
      <span aria-hidden="true" className="relative flex h-2 w-2">
        {tone === "open" && (
          <span className="absolute inset-0 rounded-full bg-ok opacity-60 motion-safe:animate-ping" />
        )}
        <span className={cn("relative h-2 w-2 rounded-full", TONES[tone].dot)} />
      </span>
      {label}
    </span>
  );
}
