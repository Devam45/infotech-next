"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Award,
  Clock,
  HandshakeIcon,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { LOCALES } from "@/i18n/config";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { WeeklyHoursList } from "@/components/public/WeeklyHoursList";
import { addressLines, mapsSearchUrl, telUrl, whatsappUrl } from "@/lib/shop";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];
const VALUE_ICONS = [HandshakeIcon, ShieldCheck, Users, Clock];

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: EASE },
};

const card =
  "rounded-3xl border border-slate-200/60 bg-white/70 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40";

export function AboutContent() {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const years = new Date().getFullYear() - shop.founded_year;
  const vars = {
    shop: shop.shop_name,
    shortName: shop.short_name,
    locality: shop.address_locality,
    region: shop.address_region,
    brands: shop.brand_partners.join(", "),
    year: shop.founded_year,
    years,
    owner: shop.owner_name,
  };
  const stats = [
    { value: `${years}+`, label: interpolate(t.about.stats.years, vars) },
    { value: String(shop.brand_partners.length), label: t.about.stats.brands },
    { value: String(LOCALES.length), label: t.about.stats.languages },
    { value: t.about.stats.alwaysOnValue, label: t.about.stats.alwaysOn },
  ];

  return (
    <div className="relative">
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent"
        >
          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
          {interpolate(t.about.eyebrow, vars)}
        </motion.div>
        <motion.h1
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.15, delayChildren: 0.15 } },
          }}
          className="mt-6 font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl md:text-7xl"
        >
          {t.about.titleWords.map((word, i) => (
            <motion.span
              key={word}
              variants={{
                hidden: { opacity: 0, y: 40, filter: "blur(8px)" },
                visible: {
                  opacity: 1,
                  y: 0,
                  filter: "blur(0px)",
                  transition: { duration: 0.7, ease: EASE },
                },
              }}
              className={`inline-block ${
                i === t.about.titleWords.length - 1
                  ? "bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text pb-1 text-transparent"
                  : "mr-3"
              }`}
            >
              {word}
            </motion.span>
          ))}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {interpolate(t.about.intro, vars)}
        </motion.p>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal}>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {t.about.storyEyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {t.about.storyTitle}
          </h2>
          <div className="mt-8 space-y-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            {t.about.story.map((p) => (
              <p key={p.slice(0, 24)}>{interpolate(p, vars)}</p>
            ))}
          </div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {t.about.valuesEyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {t.about.valuesTitle}
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {t.about.valuesSubtitle}
          </p>
        </motion.div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {t.about.values.map((value, i) => {
            const Icon = VALUE_ICONS[i % VALUE_ICONS.length]!;
            return (
              <motion.li
                key={value.title}
                {...reveal}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className={`${card} group p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl`}
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-accent/10">
                  <Icon className="h-6 w-6 text-brand-accent" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {value.description}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </section>

      {shop.quality_policy && (
        <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <motion.figure {...reveal} className={`${card} p-8`}>
            <figcaption className="flex items-center gap-3 text-sm font-semibold uppercase tracking-widest text-brand-accent">
              <Award className="h-5 w-5" aria-hidden="true" />
              {t.about.policyTitle}
            </figcaption>
            <blockquote className="mt-4 font-display text-xl italic leading-relaxed text-slate-700 dark:text-slate-200 sm:text-2xl">
              &ldquo;{shop.quality_policy}&rdquo;
            </blockquote>
          </motion.figure>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.dl
          {...reveal}
          className="grid grid-cols-2 gap-px overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-brand-light to-brand-accent shadow-2xl lg:grid-cols-4"
        >
          {stats.map((s) => (
            <div key={s.label} className="bg-slate-900/20 p-8 text-center backdrop-blur-sm">
              <dd className="font-display text-3xl font-bold text-white sm:text-4xl">{s.value}</dd>
              <dt className="mt-1 text-sm text-white/85">{s.label}</dt>
            </div>
          ))}
        </motion.dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            {...reveal}
            className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-800 to-brand shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-accent/40 blur-3xl"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white">
              <div className="rounded-3xl bg-white/95 p-5 shadow-xl">
                <Image src="/logo-iss.png" alt="" width={160} height={90} className="h-14 w-auto" />
              </div>
              <p className="font-display text-2xl font-bold">{shop.short_name}</p>
              <p className="text-sm text-white/80">{shop.address_locality}</p>
            </div>
          </motion.div>
          <motion.div {...reveal}>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t.about.teamEyebrow}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {t.about.teamTitle}
            </h2>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t.about.team.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <p className="mt-6 text-sm font-semibold text-slate-900 dark:text-white">
              {interpolate(t.about.signature, vars)}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div {...reveal} className={`${card} p-8`}>
          <div className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-accent/10">
              <MapPin className="h-6 w-6 text-brand-accent" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {t.about.visitTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{t.about.visitBody}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                {t.about.address}
              </h3>
              <address className="mt-2 text-sm not-italic leading-relaxed text-slate-700 dark:text-slate-300">
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              <a
                href={mapsSearchUrl(shop.shop_name, shop)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {t.common.openInMaps}
              </a>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                {t.about.hours}
              </h3>
              <WeeklyHoursList hours={shop.weekly_hours} t={t} locale={locale} className="mt-2" />
            </div>
          </div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 text-center shadow-2xl sm:p-12">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />
          <div className="relative">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              {t.about.finalEyebrow}
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.about.finalTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              {t.about.finalBody}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => openChat()}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 shadow-lg transition-transform hover:scale-[1.03]"
              >
                <Sparkles className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                {t.common.askAi}
              </button>
              <a
                href={whatsappUrl(shop.phone_mobile, interpolate(t.wa.about, vars))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition-transform hover:scale-[1.03]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t.common.whatsappUs}
              </a>
              <a
                href={telUrl(shop.phone_mobile)}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-transform hover:scale-[1.03]"
              >
                <Phone className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                {t.about.call}
              </a>
              <Link
                href="/inventory"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-transform hover:scale-[1.03]"
              >
                {t.about.browse}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
