"use client";

/**
 * The way back, the places, and the way on: on screen the whole time a 3D
 * story is. Sits at the end of the story's flow and sticks to the bottom.
 */

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { PillTabs, type PillTab } from "./ui/PillTabs";

export function StoryBar({
  label,
  places,
  step,
  go,
  className,
}: {
  label: string;
  places: PillTab[];
  step: number;
  go: (step: number) => void;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={label}
      className={cn(
        "narrow:field-maroon pointer-events-none sticky bottom-0 z-20 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 wide:pb-[clamp(0.5rem,2.2svh,1.25rem)]",
        className,
      )}
    >
      <div className="pointer-events-auto flex min-w-0 max-w-full items-center gap-2 rounded-full wide:bg-[rgb(var(--f-maroon))] wide:p-1.5 wide:text-white wide:shadow-lift">
        <button
          type="button"
          onClick={() => go(step - 1)}
          disabled={step === 0}
          aria-label={t.common.back}
          className="knob bg-white/20"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <PillTabs
          label={label}
          items={places}
          value={places[step]?.key ?? null}
          onChange={(key) => go(places.findIndex((p) => p.key === key))}
          className="min-w-0"
          tabClassName="px-3 text-base font-bold xl:px-4"
        />
        <button
          type="button"
          onClick={() => go(step + 1)}
          aria-label={t.common.next}
          className="knob bg-warm text-[#3a0a1c]"
        >
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
