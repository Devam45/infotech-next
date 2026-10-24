/**
 * The demo table's fixtures, shared by every laptop on the site:
 * - SpecCable: the security cable from the lock block, coiled, its ring
 *   threading the spec tag's punched hole (drawn for a tag set 12px in, 28px
 *   down, with its hole centred 1.6rem from its left edge, see
 *   `.spec-tag::before`). It draws above the tag so the ring shows.
 * - OnCounter: a stretch of laminate under a single laptop, so it stands
 *   on the shop's counter and its screen light lands on something.
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SpecCable() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 78"
      className="pointer-events-none absolute -top-6 left-0 z-10 h-[78px] w-16 overflow-visible text-[#4b5563] dark:text-[#d4d4d8]"
    >
      <rect x="1" y="0" width="9" height="11" rx="2" fill="currentColor" />
      <path
        d="M5.5 11 q0 7 5 8 q7 2 0 5 q-7 3 0 6 q7 3 0 6 q-6 3 2 7 C 22 47, 34 52, 37.6 66.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* The ring through the hole: over the tag above the hole, behind it below. */}
      <path
        d="M33.4 66.4 a4.2 4.2 0 0 1 8.4 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M41.8 66.4 a4.2 4.2 0 0 1 -8.4 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}

export function OnCounter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate", className)}>
      {/* The laminate from the deck down, wider than the laptop, front edge below. */}
      <div aria-hidden="true" className="table-top absolute -inset-x-[14%] -bottom-[30%] top-[70%] -z-10 rounded-t-sm" />
      {children}
    </div>
  );
}
