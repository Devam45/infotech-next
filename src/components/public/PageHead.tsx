import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const FIELDS = {
  cobalt: "field-cobalt",
  coal: "field-coal",
  bubble: "field-bubble",
  acid: "field-acid",
  coral: "field-coral",
};

/** The colour block at the top of a page: its title, a line about it, and what you do first. */
export function PageHead({
  field,
  title,
  intro,
  children,
}: {
  field: keyof typeof FIELDS;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={cn(FIELDS[field], "px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20")}>
      <div className="mx-auto max-w-7xl">
        <h1 className="max-w-[16ch] text-balance font-display text-[clamp(2.75rem,1.4rem+5.4vw,6.25rem)]">
          {title}
        </h1>
        {intro && <p className="mt-5 max-w-[56ch] text-lg sm:text-xl">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
