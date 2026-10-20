"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, MapPin, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { LOCALES } from "@/i18n/config";
import { useShop } from "@/components/providers/ShopProvider";
import { mapsSearchUrl, telUrl } from "@/lib/shop";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

export function HomeOwner() {
  const { t } = useI18n();
  const shop = useShop();
  const years = new Date().getFullYear() - shop.founded_year;
  const vars = {
    shop: shop.shop_name,
    locality: shop.address_locality,
    year: shop.founded_year,
    years,
    owner: shop.owner_name,
  };

  const stats = [
    { value: `${years}+`, label: interpolate(t.owner.statYears, vars) },
    { value: String(shop.brand_partners.length), label: t.owner.statBrands },
    { value: String(LOCALES.length), label: t.owner.statLanguages },
  ];

  return (
    <section className="relative py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-brand-light to-brand-accent shadow-2xl">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 80%, rgba(255,255,255,0.45) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.35) 0%, transparent 50%)",
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-[0.15] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:32px_32px]"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center text-white">
              <div className="rounded-3xl bg-white/90 p-5 shadow-xl backdrop-blur-md">
                <Image src="/logo-iss.png" alt="" width={160} height={90} className="h-16 w-auto" />
              </div>
              <p className="font-display text-2xl font-bold drop-shadow">{shop.short_name}</p>
              {shop.tagline && (
                <p className="text-xs font-semibold uppercase tracking-[0.3em] opacity-90">
                  {shop.tagline}
                </p>
              )}
            </div>
            <div className="absolute bottom-5 left-5 right-5 grid grid-cols-3 gap-2">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-white/95 px-3 py-3 text-center shadow-lg backdrop-blur-sm dark:bg-slate-900/90"
                >
                  <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {s.value}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-600 dark:text-slate-400">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-6 -top-6 -z-10 h-32 w-32 rounded-full bg-brand-accent/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-8 -left-8 -z-10 h-40 w-40 rounded-full bg-brand/25 blur-2xl"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        >
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            {interpolate(t.owner.eyebrow, vars)}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            {t.owner.title}
          </h2>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {t.owner.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{interpolate(paragraph, vars)}</p>
            ))}
          </div>
          <p className="mt-6 text-sm font-semibold text-slate-900 dark:text-white">
            {interpolate(t.owner.signature, vars)}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-slate-200/60 pt-6 text-sm dark:border-slate-700/60">
            <a
              href={mapsSearchUrl(shop.shop_name, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-slate-700 transition-colors hover:text-brand-accent dark:text-slate-300"
            >
              <MapPin className="h-4 w-4 text-brand-accent" aria-hidden="true" />
              {shop.address_locality}
            </a>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <a
              href={telUrl(shop.phone_mobile)}
              className="inline-flex items-center gap-2 text-slate-700 transition-colors hover:text-brand-accent dark:text-slate-300"
            >
              <Phone className="h-4 w-4 text-brand-accent" aria-hidden="true" />
              {t.owner.tapToCall}
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
