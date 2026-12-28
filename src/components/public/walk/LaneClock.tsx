"use client";

/** The time in the lane: slide it through the day and night, and open or shut the gate. */

import { useI18n } from "@/i18n/client";
import { formatClock } from "@/i18n/format";
import { SquashSwitch } from "@/components/public/ui/SquashSwitch";

export function LaneClock({
  minutes,
  onMinutes,
  gate,
  onGate,
}: {
  minutes: number;
  onMinutes: (minutes: number) => void;
  gate: boolean;
  onGate: (open: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const time = formatClock(minutes, locale);
  return (
    <div className="pointer-events-auto z-10 flex h-12 items-center gap-4 bg-stone/80 px-4 wide:absolute wide:bottom-24 wide:right-[max(1.5rem,calc((100vw-84rem)/2+2rem))] wide:w-[min(27rem,40vw)] wide:rounded-xl">
      <span className="tabular w-[4.75rem] shrink-0 whitespace-nowrap font-bold">{time}</span>
      <input
        type="range"
        min={0}
        max={24 * 60 - 10}
        step={10}
        value={minutes}
        onChange={(e) => onMinutes(Number(e.target.value))}
        aria-label={t.walk.time}
        aria-valuetext={time}
        className="slider min-w-0 flex-1"
      />
      <span className="flex items-center gap-2.5 whitespace-nowrap text-[15px] font-bold">
        <span aria-hidden="true">{t.walk.gate}</span>
        <SquashSwitch checked={gate} onChange={onGate} label={t.walk.gate} />
      </span>
    </div>
  );
}
