import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const FIELDS = {
  sky: "field-sky",
  maroon: "field-maroon",
  leaf: "field-leaf",
  mari: "field-mari",
};

/** The painted wall at the top of a page: its title, a line about it, and what you do first. */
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
    <header className={cn(FIELDS[field], "px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16")}>
      <div className="mx-auto max-w-7xl">
        <h1
          className={cn(
            "max-w-[18ch] text-balance font-display text-[clamp(2.4rem,1.4rem+4vw,5rem)]",
            field === "mari" ? "text-[#6e1536]" : "painted-light",
          )}
        >
          {title}
        </h1>
        {intro && <p className="mt-5 max-w-[56ch] text-lg sm:text-xl">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
