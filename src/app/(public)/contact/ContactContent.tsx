"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Clock,
  ChevronDown,
  ArrowRight,
  Send,
} from "lucide-react";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { BUSINESS_EMAIL, BUSINESS_PHONE_LANDLINE } from "@/lib/seo";

const ADDRESS_LINES = [
  "Shop No. 1/A, Parshuram Bhuvan,",
  "Patkarwada, Bhagat Singh Road,",
  "Near Bank of India,",
  "Dombivli East, Maharashtra 421201",
];

const ADDRESS_FULL = "Infotech Systems and Solutions, Dombivli East, Maharashtra 421201";

const HOURS = [
  { day: "Monday", hours: "10 AM – 1 PM", note: "Half day" },
  { day: "Tuesday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Wednesday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Thursday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Friday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Saturday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Sunday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
];

const FAQS = [
  {
    question: "When are you open?",
    answer:
      "Monday is a half-day (10 AM – 1 PM). Tuesday through Sunday we're open 10 AM – 2 PM and 5 PM – 9 PM, with a closed lunch break from 2 PM to 5 PM. The status badge on every page shows our current state in real time.",
  },
  {
    question: "How long do repairs usually take?",
    answer:
      "Most laptop and printer repairs are done same-day or next-day, depending on parts availability. We'll always give you a clear timeline before starting — and call if anything changes.",
  },
  {
    question: "Do you accept UPI, cards, and cash?",
    answer:
      "Yes — UPI (all major apps), all major debit and credit cards, and cash. For larger purchases or bulk orders, we can also discuss bank transfer. No hidden charges for any payment method.",
  },
];

export function ContactContent() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const phoneDisplay = phone || "+91 XXXXX XXXXX";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi! I'd like to get in touch.")}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS_FULL)}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(ADDRESS_FULL)}&output=embed`;

  const contactMethods = [
    {
      icon: MessageCircle,
      title: "WhatsApp",
      description: "Fastest way to reach us. Typical reply within 5 minutes during shop hours.",
      cta: "Message us now",
      href: waUrl,
      external: true,
      accent: "from-green-500/20 to-green-500/5",
      iconColor: "text-green-600",
    },
    {
      icon: Phone,
      title: "Call",
      description: `Mobile: ${phoneDisplay}. Shop landline: ${BUSINESS_PHONE_LANDLINE}. Best for time-sensitive questions.`,
      cta: phoneDisplay,
      href: `tel:${phone}`,
      external: false,
      accent: "from-brand/20 to-brand/5",
      iconColor: "text-brand",
    },
    {
      icon: Mail,
      title: "Email",
      description: "Good for detailed quotes or sending us photos of a device that needs service.",
      cta: BUSINESS_EMAIL,
      href: `mailto:${BUSINESS_EMAIL}`,
      external: false,
      accent: "from-brand-accent/20 to-brand-accent/5",
      iconColor: "text-brand-accent",
    },
    {
      icon: MapPin,
      title: "Visit the shop",
      description: "Walk-ins welcome. We're a few minutes from Dombivli East station.",
      cta: "Get directions",
      href: mapsUrl,
      external: true,
      accent: "from-violet-500/20 to-violet-500/5",
      iconColor: "text-violet-600",
    },
  ];

  return (
    <div className="relative">
      {/* HERO */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent"
        >
          <Send className="h-3.5 w-3.5" />
          We&apos;d love to hear from you
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-6 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
        >
          Get in{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            touch.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          Whether it&apos;s a question about a product, a repair you need quoted, or help picking
          the right laptop for your needs &mdash; we&apos;re ready when you are. Pick whichever
          channel works best for you.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mt-6"
        >
          <OpenNowBadge />
        </motion.div>
      </section>

      {/* CONTACT METHODS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {contactMethods.map((method, i) => {
            const Icon = method.icon;
            return (
              <motion.a
                key={method.title}
                href={method.href}
                target={method.external ? "_blank" : undefined}
                rel={method.external ? "noopener noreferrer" : undefined}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${method.accent} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div className="relative">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 transition-colors group-hover:bg-white dark:bg-slate-700/60 dark:group-hover:bg-slate-800">
                    <Icon className={`h-6 w-6 ${method.iconColor}`} />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                    {method.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {method.description}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-accent">
                    {method.cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </motion.a>
            );
          })}
        </div>
      </section>

      {/* MAP + ADDRESS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="grid gap-6 lg:grid-cols-3"
        >
          <div className="overflow-hidden rounded-3xl border border-slate-200/60 bg-white/70 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40 lg:col-span-2">
            <div className="aspect-[16/10] w-full">
              <iframe
                src={mapEmbedUrl}
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Map showing Infotech Systems and Solutions in Dombivli East"
                allowFullScreen
              />
            </div>
          </div>

          <div className="flex flex-col rounded-3xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-accent/10">
              <MapPin className="h-6 w-6 text-brand-accent" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">The shop</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-slate-600 dark:text-slate-400">
              {ADDRESS_LINES.map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </address>
            <div className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              <a
                href={`tel:${BUSINESS_PHONE_LANDLINE.replace(/\D/g, "")}`}
                className="inline-flex items-center gap-1.5 hover:text-brand-accent"
              >
                <Phone className="h-3.5 w-3.5 text-brand-accent" />
                Landline: {BUSINESS_PHONE_LANDLINE}
              </a>
            </div>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-brand-accent hover:underline"
            >
              Open in Google Maps
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
        </motion.div>
      </section>

      {/* HOURS */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-slate-200/60 bg-white/70 p-8 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40"
        >
          <div className="flex items-start gap-4">
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-accent/10">
              <Clock className="h-6 w-6 text-brand-accent" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Shop hours
                </h2>
                <OpenNowBadge />
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Closed for lunch daily between 2 PM and 5 PM.
              </p>

              <table className="mt-6 w-full text-sm">
                <tbody>
                  {HOURS.map((h) => (
                    <tr
                      key={h.day}
                      className="border-b border-slate-100 last:border-0 dark:border-slate-700/40"
                    >
                      <td className="py-2.5 pr-4 font-medium text-slate-700 dark:text-slate-300">
                        {h.day}
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-600 dark:text-slate-400">
                        {h.hours}
                      </td>
                      <td className="py-2.5 pl-4 text-right text-xs text-brand-accent">
                        {h.note ?? ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      </section>

      {/* FAQ TEASER */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            Quick answers
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Before you reach out&hellip;
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            The three things customers ask most often. If yours isn&apos;t here, just message us.
          </p>
        </motion.div>

        <div className="mt-8 space-y-3">
          {FAQS.map((faq, i) => (
            <motion.details
              key={faq.question}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group rounded-2xl border border-slate-200/60 bg-white/70 backdrop-blur-md transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-slate-900 dark:text-white">
                {faq.question}
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {faq.answer}
              </div>
            </motion.details>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/faq"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:underline"
          >
            See full FAQ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 text-center shadow-2xl dark:border-slate-700/60 sm:p-12"
        >
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />

          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Easiest way to reach us?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              WhatsApp. Tap below and your message lands in our pocket. Typical reply within 5
              minutes during shop hours.
            </p>

            <div className="mt-8">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full bg-green-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-green-600/40"
              >
                <MessageCircle className="h-5 w-5" />
                WhatsApp us now
              </a>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
