"use client";

/**
 * Hold to confirm: for the few actions that clear something. The fill runs
 * while the button is pressed; letting go early undoes it. A screen
 * reader's click has no press to hold, so it gets the browser's own question.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Same length as the `.hold-fill` transition in globals.css. */
export const HOLD_MS = 1100;

export function HoldButton({
  onConfirm,
  question,
  children,
  className,
}: {
  onConfirm: () => void;
  /** Asked when the button is activated without a press (assistive tech). */
  question?: string;
  children: ReactNode;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      stop();
      onConfirm();
    }, HOLD_MS);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <button
      type="button"
      data-holding={holding}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={stop}
      onClick={(e) => {
        if (e.detail === 0 && question && window.confirm(question)) onConfirm();
      }}
      className={cn(
        "btn btn-line relative touch-none select-none overflow-hidden whitespace-nowrap",
        className,
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className="hold-fill absolute inset-0 flex items-center justify-center bg-[#b3202c] text-white [gap:inherit] [padding:inherit]"
      >
        {children}
      </span>
    </button>
  );
}
