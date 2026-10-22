"use client";

/**
 * Phone menu: a tall paper sheet with today's status, the language choice
 * and the pages in large type. Focus moves to the close button on open,
 * Escape and the backdrop close it, and page scroll is locked meanwhile.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { PUBLIC_NAV, isActivePath } from "./nav-items-public";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { OpenNowBadge } from "./OpenNowBadge";

const EASE = [0.16, 1, 0.3, 1] as const;

export function MobileNav() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.nav.openMenu}
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line/70 bg-paper/70 text-ink transition-colors hover:bg-sheet md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm"
            />

            <motion.aside
              id="mobile-nav-panel"
              role="dialog"
              aria-modal="true"
              aria-label={t.nav.menu}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: EASE }}
              className="fixed bottom-0 right-0 top-0 z-50 flex w-[88%] max-w-sm flex-col rounded-l-3xl bg-paper shadow-lift"
            >
              <div className="flex h-16 items-center justify-between px-5">
                <OpenNowBadge className="bg-sheet" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t.nav.closeMenu}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-sheet"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label={t.nav.mobile} className="flex-1 overflow-y-auto px-5 pt-4">
                {PUBLIC_NAV.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "my-0.5 flex min-h-14 items-center rounded-2xl px-4 font-display text-2xl font-bold transition-colors",
                        active ? "bg-brand/10 text-brand" : "text-ink hover:bg-sheet",
                      )}
                    >
                      {t.nav[item.key]}
                    </Link>
                  );
                })}
              </nav>

              <div className="m-3 rounded-2xl bg-sheet px-5 py-5">
                <p className="mb-2 text-sm text-ink-soft">{t.language.change}</p>
                <LanguageSwitcher className="bg-paper" />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
