"use client";

/** Search in the header: the icon uncovers one field, and Enter opens the stock list. */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function HeaderSearch() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    field.current?.focus();
    const away = (e: PointerEvent) => {
      if (!form.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const words = field.current?.value.trim();
    if (!words) return field.current?.focus();
    setOpen(false);
    router.push(`/inventory?q=${encodeURIComponent(words)}`);
  }

  return (
    <form
      ref={form}
      role="search"
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        setOpen(false);
        button.current?.focus();
      }}
      className="relative h-11 w-11 shrink-0"
    >
      <input
        ref={field}
        type="search"
        name="q"
        data-open={open}
        aria-label={t.nav.search}
        placeholder={t.nav.searchPlaceholder}
        maxLength={200}
        autoComplete="off"
        className="find-field absolute right-0 top-0 z-10 h-11 w-[min(21rem,calc(100vw-6rem))] rounded-full bg-paper pl-5 pr-12 text-base text-ink outline-none placeholder:text-ink-soft focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        ref={button}
        type={open ? "submit" : "button"}
        aria-label={t.nav.search}
        aria-expanded={open}
        onClick={(e) => {
          if (open) return;
          // The same press would otherwise submit the empty field it just opened.
          e.preventDefault();
          setOpen(true);
        }}
        className={cn(
          "knob absolute right-0 top-0 z-20 transition-colors",
          open ? "bg-warm text-[#3a0a1c]" : "hover:bg-white/15",
        )}
      >
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
}
