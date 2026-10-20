"use client";

/**
 * 404 page — served for any unmatched route. Localized and driven by shop
 * settings (WhatsApp number); offers clear ways forward.
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Home, MessageCircle, Package, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";

export default function NotFound() {
  const { t } = useI18n();
  const shop = useShop();
  const links = [
    { href: "/", label: t.errors.home, icon: Home },
    { href: "/inventory", label: t.errors.inventory, icon: Package },
    { href: "/contact", label: t.errors.contactUs, icon: Phone },
  ];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[rgb(var(--bg-base))] px-4 py-16 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex select-none items-center justify-center"
      >
        <span className="font-display text-[16rem] font-black leading-none text-brand/5 dark:text-brand-light/5 sm:text-[22rem]">
          {t.errors.notFoundCode}
        </span>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex max-w-md flex-col items-center"
      >
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          {t.errors.notFoundTitle}
        </h1>
        <p className="mt-4 text-base text-slate-600 dark:text-slate-400">{t.errors.notFoundBody}</p>
        <ul className="mt-8 grid w-full gap-3">
          {links.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-3.5 text-left shadow-sm backdrop-blur-md transition-all hover:border-brand/30 hover:shadow-md dark:border-slate-700/70 dark:bg-slate-800/60"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand dark:bg-brand-light/10 dark:text-brand-light">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {label}
                </span>
                <ArrowRight
                  className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
        <a
          href={whatsappUrl(shop.phone_mobile, t.wa.notFound)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t.common.whatsappUs}
        </a>
      </motion.div>
    </div>
  );
}
