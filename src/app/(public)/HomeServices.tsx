"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Camera, Laptop, Monitor, Network, Printer, Wrench } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";

const SERVICES = [
  { key: "laptops", icon: Laptop, href: "/inventory?category=laptops", tint: "from-blue-500/20" },
  {
    key: "desktops",
    icon: Monitor,
    href: "/inventory?category=desktops",
    tint: "from-violet-500/20",
  },
  { key: "repairs", icon: Wrench, href: "/contact", tint: "from-amber-500/20" },
  {
    key: "printers",
    icon: Printer,
    href: "/inventory?category=printers",
    tint: "from-rose-500/20",
  },
  { key: "cctv", icon: Camera, href: "/inventory?category=cctv", tint: "from-emerald-500/20" },
  {
    key: "networking",
    icon: Network,
    href: "/inventory?category=networking",
    tint: "from-cyan-500/20",
  },
] as const;

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

export function HomeServices() {
  const { t } = useI18n();
  const shop = useShop();

  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-2xl text-center"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          {t.services.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {t.services.title}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {interpolate(t.services.subtitle, { locality: shop.address_locality })}
        </p>
      </motion.div>

      <motion.ul
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.07 } } }}
        className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {SERVICES.map(({ key, icon: Icon, href, tint }) => {
          const item = t.services.items[key];
          return (
            <motion.li
              key={key}
              variants={{
                hidden: { opacity: 0, y: 24 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
              }}
            >
              <Link
                href={href}
                className="group relative block h-full overflow-hidden rounded-3xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-br ${tint} to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div className="relative">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-white shadow-sm ring-1 ring-slate-200/70 dark:from-slate-700 dark:to-slate-800 dark:ring-slate-600/50">
                    <Icon className="h-6 w-6 text-brand-accent" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 flex items-center gap-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {item.title}
                    <ArrowUpRight
                      className="h-4 w-4 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              </Link>
            </motion.li>
          );
        })}
      </motion.ul>
    </section>
  );
}
