"use client";

/**
 * Site header, a plain bar over the loud pages: the logo, the pages, search,
 * language, night colours and the phone. Phones show the logo, search and
 * the menu; the rest lives in the menu and the dock. On the home page it is
 * midnight, like the lane below it.
 */

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { splitLocalePath } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { cn } from "@/lib/utils";
import { PUBLIC_NAV, isActivePath } from "./nav-items-public";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { CallMenu } from "./ui/CallMenu";
import { HeaderSearch } from "./ui/HeaderSearch";

export function PublicHeader() {
  const pathname = usePathname();
  const { t } = useI18n();
  const shop = useShop();
  const home = splitLocalePath(pathname).path === "/";

  return (
    <header
      data-analytics-surface="header"
      className={cn(
        "sticky top-0 z-40 w-full text-ink",
        home ? "dark bg-stone" : "bg-paper shadow-[0_1px_0_rgb(var(--c-line))]",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[84rem] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="mr-auto flex min-h-11 min-w-0 items-center gap-2.5 rounded-md sm:shrink-0 sm:gap-3"
        >
          <span className="flex h-11 shrink-0 items-center rounded-xl dark:bg-white dark:px-1.5">
            <Image
              src="/logo-iss.png"
              alt={interpolate(t.common.logoAlt, { shop: shop.shop_name })}
              width={120}
              height={68}
              priority
              className="h-9 w-auto dark:h-8"
            />
          </span>
          <span className="truncate font-display text-base min-[380px]:text-lg sm:text-xl lg:hidden xl:inline">
            {shop.short_name}
          </span>
        </Link>

        <nav aria-label={t.nav.main} className="hidden items-center lg:flex">
          {/* The logo is the way home here; the phone menu lists it by name. */}
          {PUBLIC_NAV.filter((item) => item.key !== "home").map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center whitespace-nowrap rounded-lg px-3 text-ink-soft transition-colors hover:text-ink",
                  active && "bg-sheet font-bold text-ink",
                )}
              >
                {t.nav[item.key]}
              </Link>
            );
          })}
        </nav>

        <HeaderSearch />
        <LanguageSwitcher className="hidden sm:block" />
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        <div className="hidden md:block">
          <CallMenu />
        </div>
        <MobileNav />
      </div>
    </header>
  );
}
