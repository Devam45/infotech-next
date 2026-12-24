"use client";

/**
 * A row of choices with a painted pill that glides to the chosen one. The
 * pill is a second, painted copy of the row clipped to one tab, so the
 * letters change colour exactly where the pill passes. Tabs with an `href`
 * are real links.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface PillTab {
  key: string;
  label: string;
  href?: string;
  /** Spoken name when the label is an abbreviation. */
  name?: string;
  lang?: string;
}

const TAB =
  "relative flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full";

export function PillTabs({
  label,
  items,
  value,
  onChange,
  disabled,
  className,
  tabClassName = "px-4 text-base font-bold",
}: {
  label: string;
  items: PillTab[];
  value: string | null;
  onChange?: (key: string) => void;
  disabled?: boolean;
  className?: string;
  tabClassName?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [clip, setClip] = useState<string | null>(null);

  const chosen = () => row.current?.querySelector<HTMLElement>('[data-on="true"]') ?? null;
  const place = useCallback(() => {
    const tab = chosen();
    if (!row.current || !tab || !tab.offsetWidth) return setClip(null);
    const right = row.current.offsetWidth - tab.offsetLeft - tab.offsetWidth;
    setClip(`inset(4px ${right}px 4px ${tab.offsetLeft}px round 999px)`);
  }, []);

  useLayoutEffect(place);
  useEffect(() => {
    if (!row.current || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(place);
    watch.observe(row.current);
    return () => watch.disconnect();
  }, [place]);
  // Bring the chosen tab into view inside the row, never by moving the page.
  useEffect(() => {
    const tab = chosen();
    const box = scroller.current;
    if (!tab || !box || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo?.({
      left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [value]);

  return (
    <div
      ref={scroller}
      className={cn(
        "max-w-full overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <div
        ref={row}
        role="group"
        aria-label={label}
        className="relative inline-flex rounded-full bg-paper p-1 text-ink"
      >
        {items.map((item) => {
          const on = item.key === value;
          const shared = {
            "data-on": on,
            lang: item.lang,
            "aria-label": item.name,
            title: item.name,
            className: cn(
              TAB,
              tabClassName,
              "after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:outline-offset-[-3px]",
              on && clip === null && "bg-warm text-[#3a0a1c]",
            ),
          };
          return item.href ? (
            <Link
              key={item.key}
              href={item.href}
              scroll={item.href.startsWith("#")}
              aria-current={on ? "page" : undefined}
              {...shared}
            >
              {item.label}
            </Link>
          ) : (
            <button
              key={item.key}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => onChange?.(item.key)}
              {...shared}
            >
              {item.label}
            </button>
          );
        })}
        {clip && (
          <div
            aria-hidden="true"
            className="glide-top pointer-events-none absolute inset-0 flex bg-warm p-1 text-[#3a0a1c]"
            style={{ clipPath: clip }}
          >
            {items.map((item) => (
              <span key={item.key} lang={item.lang} className={cn(TAB, tabClassName)}>
                {item.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
