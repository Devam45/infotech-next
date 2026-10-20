"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Languages,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { WeeklyHoursList } from "@/components/public/WeeklyHoursList";
import { Markdown } from "@/components/public/chat/Markdown";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { addressLines, mapsEmbedUrl, mapsSearchUrl, telUrl, whatsappUrl } from "@/lib/shop";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";

export interface FaqTeaserItem {
  id: string;
  question: string;
  answer: string;
}

interface Method {
  key: string;
  icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
  href?: string;
  onClick?: () => void;
  external?: boolean;
  accent: string;
  iconColor: string;
}

const cardClass =
  "group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200/60 bg-white/70 p-6 text-left shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40";

export function ContactContent({
  faqs,
  faqsTranslated,
}: {
  faqs: FaqTeaserItem[];
  faqsTranslated: boolean;
}) {
  const { t, locale } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;
  const vars = { owner, locality: shop.address_locality, shop: shop.shop_name };
  const waHref = whatsappUrl(
    shop.phone_mobile,
    interpolate(t.wa.contact, { shortName: shop.short_name }),
  );
  const mobileDisplay = formatIndianPhoneForDisplay(shop.phone_mobile);

  const methods: Method[] = [
    {
      key: "ai",
      icon: Sparkles,
      ...t.contact.methods.ai,
      onClick: () => openChat(),
      accent: "from-brand/20 to-brand-accent/10",
      iconColor: "text-brand",
    },
    {
      key: "whatsapp",
      icon: MessageCircle,
      title: t.contact.methods.whatsapp.title,
      description: interpolate(t.contact.methods.whatsapp.description, vars),
      cta: t.contact.methods.whatsapp.cta,
      href: waHref,
      external: true,
      accent: "from-emerald-500/20 to-emerald-500/5",
      iconColor: "text-emerald-600",
    },
    {
      key: "call",
      icon: Phone,
      title: t.contact.methods.call.title,
      description: t.contact.methods.call.description,
      cta: mobileDisplay,
      href: telUrl(shop.phone_mobile),
      accent: "from-sky-500/20 to-sky-500/5",
      iconColor: "text-sky-600",
    },
    ...(shop.email
      ? [
          {
            key: "email",
            icon: Mail,
            title: t.contact.methods.email.title,
            description: t.contact.methods.email.description,
            cta: shop.email,
            href: `mailto:${shop.email}`,
            accent: "from-brand-accent/20 to-brand-accent/5",
            iconColor: "text-brand-accent",
          },
        ]
      : []),
    {
      key: "visit",
      icon: MapPin,
      title: t.contact.methods.visit.title,
      description: interpolate(t.contact.methods.visit.description, vars),
      cta: t.contact.methods.visit.cta,
      href: mapsSearchUrl(shop.shop_name, shop),
      external: true,
      accent: "from-violet-500/20 to-violet-500/5",
      iconColor: "text-violet-600",
    },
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
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {t.contact.eyebrow}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-6 font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
        >
          {t.contact.titleLead}{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            {t.contact.titleAccent}
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {t.contact.subtitle}
        </motion.p>
        <div className="mt-6">
          <OpenNowBadge />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {methods.map((m, i) => {
            const Icon = m.icon;
            const inner = (
              <>
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-br ${m.accent} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div className="relative flex h-full flex-col">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 transition-colors group-hover:bg-white dark:bg-slate-700/60 dark:group-hover:bg-slate-800">
                    <Icon className={`h-6 w-6 ${m.iconColor}`} aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {m.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {m.description}
                  </p>
                  <p className="mt-auto inline-flex items-center gap-1 break-all pt-4 text-sm font-semibold text-brand-accent">
                    {m.cta}
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </>
            );
            return (
              <motion.li
                key={m.key}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
              >
                {m.onClick ? (
                  <button type="button" onClick={m.onClick} className={cardClass}>
                    {inner}
                  </button>
                ) : (
                  <a
                    href={m.href}
                    target={m.external ? "_blank" : undefined}
                    rel={m.external ? "noopener noreferrer" : undefined}
                    className={cardClass}
                  >
                    {inner}
                  </a>
                )}
              </motion.li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="overflow-hidden rounded-3xl border border-slate-200/60 bg-white/70 shadow-sm dark:border-slate-700/60 dark:bg-slate-800/40 lg:col-span-2">
            <div className="aspect-[16/10] w-full">
              <iframe
                src={mapsEmbedUrl(shop.shop_name, shop, shop)}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={interpolate(t.contact.mapTitle, vars)}
                allowFullScreen
              />
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col rounded-3xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-accent/10">
                <MapPin className="h-6 w-6 text-brand-accent" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
                {t.contact.shopTitle}
              </h2>
              <address className="mt-3 text-sm not-italic leading-relaxed text-slate-600 dark:text-slate-400">
                <span className="block font-medium text-slate-800 dark:text-slate-200">
                  {shop.shop_name}
                </span>
                {addressLines(shop).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              {shop.phone_landline && (
                <a
                  href={telUrl(shop.phone_landline)}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand-accent dark:text-slate-400"
                >
                  <Phone className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
                  {interpolate(t.contact.landline, { landline: shop.phone_landline })}
                </a>
              )}
            </div>
            <div className="rounded-3xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-slate-900 dark:text-white">
                  <Clock className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                  {t.contact.hoursTitle}
                </h2>
              </div>
              <WeeklyHoursList
                hours={shop.weekly_hours}
                t={t}
                locale={locale}
                className="mt-4 w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            {t.contact.faqEyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {t.contact.faqTitle}
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {t.contact.faqSubtitle}
          </p>
          {faqsTranslated && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {t.contact.aiTranslated}
            </p>
          )}
          <div className="mt-8 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.id}
                className="group rounded-2xl border border-slate-200/60 bg-white/70 backdrop-blur-md transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-slate-900 dark:text-white">
                  {faq.question}
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  <Markdown text={faq.answer} />
                </div>
              </details>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline"
            >
              {t.contact.faqAll}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 text-center shadow-2xl dark:border-slate-700/60 sm:p-12">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.contact.finalTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              {interpolate(t.contact.finalBody, vars)}
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.03]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              {t.contact.finalCta}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
