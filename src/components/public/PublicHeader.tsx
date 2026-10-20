"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { splitWordmark } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { PUBLIC_NAV, isActivePath } from "./nav-items-public";
import { OpenNowBadge } from "./OpenNowBadge";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function PublicHeader() {
  const pathname = usePathname();
  const { t } = useI18n();
  const shop = useShop();
  const [lead, rest] = splitWordmark(shop.short_name);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-analytics-surface="header"
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled
          ? "border-b border-slate-200/60 bg-white/75 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/75"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5">
            <Image
              src="/logo-iss.png"
              alt={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
              width={120}
              height={68}
              priority
              className="h-9 w-auto transition-transform duration-300 group-hover:scale-105 sm:h-10"
            />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
                {lead} {rest && <span className="text-brand dark:text-brand-light">{rest}</span>}
              </span>
              {shop.tagline && (
                <span className="hidden truncate text-[10px] font-semibold uppercase tracking-widest text-brand-accent sm:block">
                  {shop.tagline}
                </span>
              )}
            </div>
          </Link>
          <div className="hidden xl:block">
            <OpenNowBadge />
          </div>
        </div>

        <nav aria-label={t.nav.main} className="hidden items-center gap-0.5 md:flex">
          {PUBLIC_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                )}
              >
                {t.nav[item.key]}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>

      {/* Compact status + language row on small screens */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-200/30 px-4 py-1.5 dark:border-slate-700/30 xl:hidden">
        <OpenNowBadge />
        <LanguageSwitcher className="sm:hidden" />
      </div>
    </header>
  );
}
