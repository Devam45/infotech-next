"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { computeOpenStatus, type OpenStatus } from "@/core/domain/opening-hours";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { formatClock, interpolate } from "@/i18n/format";

const CLOSING_SOON_MINUTES = 30;

const TONES = {
  open: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  closing: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  closed: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300",
};
const DOTS = { open: "bg-emerald-500", closing: "bg-amber-500", closed: "bg-rose-500" };

export function OpenNowBadge() {
  const shop = useShop();
  const { t, locale } = useI18n();
  const [status, setStatus] = useState<OpenStatus | null>(null);

  useEffect(() => {
    const tick = () =>
      setStatus(computeOpenStatus(shop.weekly_hours, new Date(), shop.time_zone));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [shop.weekly_hours, shop.time_zone]);

  if (!status) {
    return (
      <span className="inline-flex h-7 items-center rounded-full bg-slate-100 px-3 text-xs text-slate-500 dark:bg-slate-800">
        {t.hours.checking}
      </span>
    );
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
    const template =
      status.next.dayOffset === 0
        ? t.hours.closedOpensToday
        : status.next.dayOffset === 1
          ? t.hours.closedOpensTomorrow
          : t.hours.closedOpensDay;
    label = interpolate(template, { time, day: t.days[status.next.weekday] });
  }

  return (
    <motion.span
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium ${TONES[tone]}`}
    >
      <span className="relative inline-flex h-2 w-2">
        {status.open && (
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${DOTS[tone]}`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${DOTS[tone]}`} />
      </span>
      {label}
    </motion.span>
  );
}
