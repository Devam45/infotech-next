"use client";

/**
 * Phone menu: a sheet with today's status, the pages in large letters,
 * language, night colours and the phone number. Focus moves to the close
 * button on open, Escape and the backdrop close it, and page scroll is
 * locked meanwhile.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { Menu, Phone, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";
import { telUrl } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { PUBLIC_NAV, isActivePath } from "./nav-items-public";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { OpenNowBadge } from "./OpenNowBadge";
import { ThemeToggle } from "./ThemeToggle";

const EASE = [0.16, 1, 0.3, 1] as const;

export function MobileNav() {
  const { t } = useI18n();
  const shop = useShop();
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
        className="knob bg-sheet lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-black/60"
            />

            <m.aside
              id="mobile-nav-panel"
              role="dialog"
              aria-modal="true"
              aria-label={t.nav.menu}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: EASE }}
              className="fixed bottom-0 right-0 top-0 z-50 flex w-[88%] max-w-sm flex-col bg-paper text-ink shadow-lift"
            >
              <div className="flex h-16 items-center justify-between px-5">
                <OpenNowBadge className="bg-sheet" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t.nav.closeMenu}
                  className="knob bg-sheet"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label={t.nav.mobile} className="flex-1 overflow-y-auto px-5 pt-2">
                {PUBLIC_NAV.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "my-0.5 flex min-h-12 items-center rounded-xl px-4 font-display text-2xl transition-colors",
                        active ? "bg-sheet" : "text-ink-soft hover:text-ink",
                      )}
                    >
                      {t.nav[item.key]}
                    </Link>
                  );
                })}
              </nav>

              <div className="space-y-4 px-5 pb-6 pt-4">
                <div className="flex items-center justify-between gap-4 pl-4">
                  <span className="font-bold">{t.language.label}</span>
                  <LanguageSwitcher />
                </div>
                <div className="flex items-center justify-between gap-4 pl-4">
                  <span className="font-bold">{t.theme.night}</span>
                  <ThemeToggle />
                </div>
                <a href={telUrl(shop.phone_mobile)} className="btn btn-main w-full">
                  <Phone aria-hidden="true" />
                  <span className="tabular">{formatIndianPhoneForDisplay(shop.phone_mobile)}</span>
                </a>
              </div>
            </m.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
