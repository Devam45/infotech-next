"use client";

/**
 * The way back, the places, and the way on: on screen the whole time the
 * walk is. The line over each place fills as you pass it.
 */

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function StoryBar({
  label,
  places,
  step,
  go,
}: {
  label: string;
  places: Array<{ key: string; label: string }>;
  step: number;
  go: (step: number) => void;
}) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={label}
      className="pointer-events-auto mx-auto flex w-full max-w-[84rem] items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:px-6 wide:pb-5 sm:gap-4 lg:px-8"
    >
      <button
        type="button"
        onClick={() => go(step - 1)}
        disabled={step === 0}
        aria-label={t.common.back}
        className="knob bg-sheet"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 gap-1.5 sm:gap-3">
        {places.map(({ key, label: name }, i) => (
          <button
            key={key}
            type="button"
            aria-current={i === step ? "step" : undefined}
            onClick={() => go(i)}
            className={cn(
              "relative flex min-h-11 min-w-0 flex-1 items-center text-[13px] font-bold transition-colors duration-200 sm:text-base",
              i === step ? "text-ink" : "text-ink-soft [@media(hover:hover)]:hover:text-ink",
            )}
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] overflow-hidden rounded-full bg-ink/25"
            >
              <span
                className={cn(
                  "block h-full origin-left bg-lamp transition-transform duration-300 ease-pop",
                  i > step && "scale-x-0",
                )}
              />
            </span>
            <span className="truncate">{name}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => go(step + 1)}
        aria-label={t.common.next}
        className="knob bg-brand text-brand-ink"
      >
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </nav>
  );
}
