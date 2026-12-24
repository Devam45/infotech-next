/**
 * OnCounter: a stretch of laminate under a single laptop, so it stands on
 * the shop's counter and its screen light lands on something.
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function OnCounter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate", className)}>
      {/* The laminate from the deck down, wider than the laptop; a fixed overhang so it never runs into what follows. */}
      <div aria-hidden="true" className="table-top absolute -inset-x-[14%] -bottom-8 top-[70%] -z-10 rounded-t-sm" />
      {children}
    </div>
  );
}
