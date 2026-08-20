"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { PUBLIC_NAV } from "./nav-items-public";
import { OpenNowBadge } from "./OpenNowBadge";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { SITE_TAGLINE } from "@/lib/seo";

export function PublicHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-slate-200/60 bg-white/80 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-900/80"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand: logo + wordmark + tagline */}
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5">
            {/* Logo — the ISS monogram from the business card.
                Source asset: public/logo-iss.png (transparent PNG).
                Sized so it sits cleanly in the 64px-tall header. */}
            <Image
              src="/logo-iss.png"
              alt="Infotech Systems and Solutions logo"
              width={120}
              height={68}
              priority
              className="h-9 w-auto transition-transform duration-300 group-hover:scale-105 sm:h-10"
            />

            {/* Wordmark + tagline stack */}
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
                Infotech <span className="text-brand dark:text-brand-light">Systems</span>
              </span>
              <span className="hidden truncate text-[10px] font-medium uppercase tracking-widest text-brand-accent sm:block">
                {SITE_TAGLINE}
              </span>
            </div>
          </Link>

          <div className="hidden sm:block">
            <OpenNowBadge />
          </div>
        </div>

        {/* Desktop nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right cluster */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>

      {/* On mobile, show Open Now under the main bar */}
      <div className="border-t border-slate-200/30 px-4 py-1.5 sm:hidden dark:border-slate-700/30">
        <OpenNowBadge />
      </div>
    </header>
  );
}