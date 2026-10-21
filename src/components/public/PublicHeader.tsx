"use client";

/**
 * Site header: a plain bar — the shop's label, the pages, today's hours,
 * language and theme. Phones show the label and the menu only; hours and
 * languages live in the menu sheet and the bottom action bar does calling.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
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
        "sticky top-0 z-40 w-full transition-colors duration-200",
        scrolled ? "bg-paper" : "bg-stone",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3">
          {/* The logo always sits on its own light label, so the navy mark
              reads in dark mode too. */}
          <span className="flex h-11 items-center bg-[#f6f5f1] px-2">
            <Image
              src="/logo-iss.png"
              alt={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
              width={120}
              height={68}
              priority
              className="h-8 w-auto"
            />
          </span>
          <span className="truncate font-display text-xl font-bold text-ink">
            {shop.short_name}
          </span>
        </Link>

        <nav aria-label={t.nav.main} className="hidden items-center md:flex">
          {PUBLIC_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center whitespace-nowrap px-2.5 text-[15px] font-medium transition-colors lg:px-3",
                  active ? "text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                {t.nav[item.key]}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-3 bottom-1 h-[3px] origin-left bg-brand transition-transform duration-200",
                    active ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden xl:block">
            <OpenNowBadge />
          </div>
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
