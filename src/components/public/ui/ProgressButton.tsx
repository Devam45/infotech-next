"use client";

/**
 * A submit button that turns into its own progress bar while the answer is
 * on its way, and back again when it arrives.
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ProgressButton({
  pending,
  busyLabel,
  children,
  className,
}: {
  pending: boolean;
  busyLabel: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      aria-disabled={pending}
      data-busy={pending}
      onClick={(e) => {
        if (pending) e.preventDefault();
      }}
      className={cn("go btn relative text-brand-ink", className)}
    >
      <span aria-hidden="true" className="go-plate absolute inset-0 bg-brand" />
      <span aria-hidden="true" className="go-fill absolute inset-0 bg-brand" />
      <span className="go-text relative inline-flex items-center gap-2">{children}</span>
      <span role="status" className="sr-only">
        {pending ? busyLabel : ""}
      </span>
    </button>
  );
}
