"use client";

/**
 * 404 Not Found page — INF-085.
 *
 * Placed at src/app/not-found.tsx — Next.js App Router serves this
 * automatically for any unmatched route.
 *
 * Design: matches the public site's visual language (mesh gradient
 * atmosphere, brand-blue / brand-accent palette, framer-motion entrance)
 * while giving the customer clear paths forward — home, inventory,
 * contact, or WhatsApp.
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { Home, Package, Phone, ArrowRight } from "lucide-react";
import { BUSINESS_PHONE_DISPLAY } from "@/lib/seo";

const QUICK_LINKS = [
  {
    href: "/",
    label: "Home",
    description: "Back to the main page",
    icon: Home,
  },
  {
    href: "/inventory",
    label: "Browse Products",
    description: "Laptops, desktops, and accessories",
    icon: Package,
  },
  {
    href: "/contact",
    label: "Contact Us",
    description: "Visit, call, or WhatsApp",
    icon: Phone,
  },
] as const;

export default function NotFound() {
  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-16 text-center">
      {/* 404 large background number — decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
      >
        <span className="text-[20rem] font-black leading-none text-brand/5 dark:text-brand-light/5">
          404
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent dark:border-brand-accent/30 dark:bg-brand-accent/10">
          <span className="relative inline-flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-accent opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-accent" />
          </span>
          Page not found
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-4xl font-bold tracking-tight text-[rgb(var(--text-primary))] sm:text-5xl">
          This page doesn&apos;t exist.
        </h1>

        {/* Subtext */}
        <p className="mb-10 max-w-md text-base text-[rgb(var(--text-secondary))]">
          The link might be outdated or mistyped. You can head back to a page that does exist, or
          reach Rahul directly on WhatsApp.
        </p>

        {/* Quick links */}
        <div className="mb-8 grid w-full max-w-md gap-3">
          {QUICK_LINKS.map(({ href, label, description, icon: Icon }, i) => (
            <motion.div
              key={href}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.2 + i * 0.08 }}
            >
              <Link
                href={href}
                className="group flex items-center gap-4 rounded-xl border border-[rgb(var(--border-subtle))] bg-[rgb(var(--bg-surface))] px-4 py-3.5 text-left shadow-sm transition-all hover:border-brand/30 hover:shadow-md dark:hover:border-brand-light/30"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand dark:bg-brand-light/10 dark:text-brand-light">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-[rgb(var(--text-primary))]">
                    {label}
                  </span>
                  <span className="block text-xs text-[rgb(var(--text-secondary))]">
                    {description}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[rgb(var(--text-secondary))] transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* WhatsApp CTA */}
        <motion.a
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          href={`https://wa.me/${BUSINESS_PHONE_DISPLAY.replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I need some help.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-[rgb(var(--text-secondary))] transition-colors hover:text-green-600 dark:hover:text-green-400"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green-600/10 text-green-600 dark:bg-green-500/10 dark:text-green-400">
            <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.532 5.859L.057 23.25a.75.75 0 0 0 .914.914l5.389-1.474A11.953 11.953 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.717 9.717 0 0 1-4.956-1.354l-.355-.211-3.682 1.007 1.008-3.68-.212-.356A9.717 9.717 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z" />
            </svg>
          </span>
          WhatsApp Rahul at {BUSINESS_PHONE_DISPLAY}
        </motion.a>
      </motion.div>
    </div>
  );
}
