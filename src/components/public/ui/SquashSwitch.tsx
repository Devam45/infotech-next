"use client";

/** An on/off switch whose thumb squashes as it is thrown across. */

import { useRef } from "react";
import { cn } from "@/lib/utils";

const TRAVEL = 24;

export function SquashSwitch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  const thumb = useRef<HTMLSpanElement>(null);

  function flip() {
    const next = !checked;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const [from, to] = next ? [0, TRAVEL] : [TRAVEL, 0];
      thumb.current?.animate?.(
        [
          { transform: `translateX(${from}px)` },
          { transform: `translateX(${TRAVEL / 2}px) scale(1.2, 0.88)`, offset: 0.35 },
          { transform: `translateX(${to}px) scale(0.95, 1.04)`, offset: 0.7 },
          { transform: `translateX(${to}px)` },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
    onChange(next);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={flip}
      className={cn(
        "relative h-[34px] w-[58px] shrink-0 rounded-full p-[5px] transition-colors duration-200 after:absolute after:-inset-[5px]",
        checked ? "bg-brand" : "bg-[color-mix(in_srgb,currentColor_42%,transparent)]",
        className,
      )}
    >
      <span
        ref={thumb}
        aria-hidden="true"
        className="block h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.4)] dark:bg-paper"
        style={{ transform: checked ? `translateX(${TRAVEL}px)` : undefined }}
      />
    </button>
  );
}
