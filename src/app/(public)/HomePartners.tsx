"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";

/**
 * Brand accent colours for well-known manufacturers. Which brands appear
 * is driven by shop settings; brands without an entry use a neutral style.
 */
const BRAND_COLORS: Record<string, string> = {
  dell: "#007DB8",
  acer: "#83B81A",
  asus: "#00539B",
  intel: "#0071C5",
  lenovo: "#E2231A",
  hp: "#0096D6",
  samsung: "#1428A0",
  lg: "#A50034",
  canon: "#CC0000",
  epson: "#003399",
  brother: "#0D2C6C",
  "tp-link": "#4ACBD6",
  hikvision: "#E60012",
  "cp plus": "#E31E24",
  msi: "#FF0000",
  microsoft: "#737373",
  logitech: "#00B8FC",
};

export function HomePartners() {
  const { t } = useI18n();
  const shop = useShop();
  if (shop.brand_partners.length === 0) return null;

  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-2xl text-center"
      >
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t.partners.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {t.partners.title}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {t.partners.subtitle}
        </p>
      </motion.div>

      <motion.ul
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }}
        className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
      >
        {shop.brand_partners.map((brand) => {
          const color = BRAND_COLORS[brand.toLowerCase()];
          return (
            <motion.li
              key={brand}
              variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
              whileHover={{ y: -4 }}
              className="group relative flex aspect-[3/2] items-center justify-center overflow-hidden rounded-3xl border border-slate-200/60 bg-white/80 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/60"
              style={color ? { boxShadow: `inset 0 0 0 1px ${color}22` } : undefined}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{ background: color ? `${color}0D` : undefined }}
              />
              <span
                className="relative font-display text-xl font-bold tracking-tight transition-transform duration-300 group-hover:scale-105 sm:text-2xl"
                style={{ color: color ?? undefined }}
              >
                {brand}
              </span>
            </motion.li>
          );
        })}
      </motion.ul>

      <p className="mt-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.partners.footnote}
      </p>
    </section>
  );
}
