"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getOpenState, isClosingSoon, type OpenState } from "@/lib/business-hours";

export function OpenNowBadge() {
  const [state, setState] = useState<OpenState | null>(null);
  const [closingSoon, setClosingSoon] = useState(false);

  useEffect(() => {
    function tick() {
      const s = getOpenState();
      setState(s);
      setClosingSoon(isClosingSoon(s));
    }
    tick();
    const interval = setInterval(tick, 60_000); // refresh every minute
    return () => clearInterval(interval);
  }, []);

  if (!state) {
    return (
      <span className="inline-flex h-7 items-center rounded-full bg-slate-100 px-3 text-xs text-slate-500 dark:bg-slate-800">
        Checking hours…
      </span>
    );
  }

  // Decide color tone
  const tone = !state.open
    ? "closed"
    : closingSoon
      ? "closing"
      : "open";

  const colors = {
    open: {
      bg: "bg-green-50 dark:bg-green-950/50",
      border: "border-green-200 dark:border-green-800",
      text: "text-green-800 dark:text-green-300",
      dot: "bg-green-500",
    },
    closing: {
      bg: "bg-amber-50 dark:bg-amber-950/50",
      border: "border-amber-200 dark:border-amber-800",
      text: "text-amber-800 dark:text-amber-300",
      dot: "bg-amber-500",
    },
    closed: {
      bg: "bg-rose-50 dark:bg-rose-950/50",
      border: "border-rose-200 dark:border-rose-800",
      text: "text-rose-800 dark:text-rose-300",
      dot: "bg-rose-500",
    },
  }[tone];

  const label = state.open
    ? closingSoon
      ? `Closing soon · ${state.closesAt}`
      : `Open now · Closes ${state.closesAt}`
    : `Closed · Opens ${state.opensAt}`;

  return (
    <motion.span
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`inline-flex h-7 items-center gap-2 rounded-full border ${colors.bg} ${colors.border} px-3 text-xs font-medium ${colors.text}`}
    >
      <span className="relative inline-flex h-2 w-2">
        {state.open && (
          <span className={`absolute inline-flex h-full w-full rounded-full ${colors.dot} opacity-75 animate-pulse-soft`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${colors.dot}`} />
      </span>
      {label}
    </motion.span>
  );
}