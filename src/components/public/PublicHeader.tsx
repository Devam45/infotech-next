"use client";

/**
 * Site header: a thin frosted bar, always — the shop's label, the pages as
 * plain links (the current one in full ink), today's hours, language and
 * theme. Phones show the label and the menu only; hours and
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
        "glass sticky top-0 z-40 w-full border-x-0 border-t-0 transition-[border-color] duration-300",
        scrolled ? "border-b-line/60" : "border-b-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3">
          {/* The logo always sits on its own light label, so the navy mark
              reads in dark mode too. */}
          <span className="flex h-10 items-center rounded-lg bg-white px-1.5">
            <Image
              src="/logo-iss.png"
              alt={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
              width={120}
              height={68}
              priority
              className="h-7 w-auto"
            />
          </span>
          <span className="truncate font-display text-lg font-semibold text-ink">
            {shop.short_name}
          </span>
        </Link>

        <nav
          aria-label={t.nav.main}
          className="hidden items-center md:flex"
        >
          {PUBLIC_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center whitespace-nowrap px-3 text-[15px] transition-colors lg:px-4",
                  active ? "font-semibold text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                {t.nav[item.key]}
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
