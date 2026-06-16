"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  Heart,
  MapPin,
  Phone,
  MessageCircle,
  Wrench,
  Sparkles,
  HandshakeIcon,
  ShieldCheck,
  Users,
  Clock,
  Package,
  Award,
} from "lucide-react";
import { BUSINESS_QUALITY_POLICY } from "@/lib/seo";

const wordVariants = {
  hidden: { opacity: 0, y: 40, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const containerVariants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.2 } },
};

const VALUES = [
  {
    icon: HandshakeIcon,
    title: "Honest pricing",
    description:
      "No inflated quotes, no hidden charges. The price we tell you on day one is what you pay on day thirty.",
  },
  {
    icon: ShieldCheck,
    title: "We stand behind what we sell",
    description:
      "If something we sold you breaks within warranty, we&apos;ll handle it. No back-and-forth, no finger-pointing.",
  },
  {
    icon: Users,
    title: "Real humans, real conversations",
    description:
      "Call us, message us, walk in. You&apos;ll get an actual answer from someone who knows your setup.",
  },
  {
    icon: Clock,
    title: "Quick turnarounds",
    description:
      "Most repairs done same-day. Setup of new laptops or printers completed before you leave the shop. We respect your time.",
  },
];

const STATS = [
  { value: "15+", label: "Years in Dombivli" },
  { value: "1000+", label: "Happy customers" },
  { value: "5", label: "Service categories" },
  { value: "5 min", label: "Avg. WhatsApp reply" },
];

export function AboutContent() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I'd like to know more about Infotech Systems.")}`;
  const mapsUrl =
    "https://www.google.com/maps/search/?api=1&query=Infotech+Systems+and+Solutions+Dombivli+East";

  return (
    <div className="relative">
      {/* ============================================================ */}
      {/* HERO                                                          */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent"
        >
          <Heart className="h-3.5 w-3.5" />
          Built in Dombivli, since 2010
        </motion.div>

        <motion.h1
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="mt-6 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl md:text-7xl"
        >
          <motion.span variants={wordVariants} className="inline-block">
            A shop
          </motion.span>{" "}
          <motion.span variants={wordVariants} className="inline-block">
            that picks up
          </motion.span>{" "}
          <motion.span
            variants={wordVariants}
            className="inline-block bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent"
          >
            the phone.
          </motion.span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.6 }}
          className="mt-8 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          Infotech Systems and Solutions is a family-run computer shop in Dombivli East,
          Maharashtra. As an authorized dealer for Dell, Acer, Asus, HP, Lenovo and Intel,
          we&apos;ve served families, students, and small businesses across the neighborhood for
          over fifteen years &mdash; one honest conversation at a time.
        </motion.p>
      </section>

      {/* ============================================================ */}
      {/* STORY                                                         */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            Our story
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            From one repair to a thousand relationships.
          </h2>

          <div className="mt-8 space-y-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            <p>
              We started small &mdash; a single shop, a single workbench, and the conviction that
              local customers deserve better than a faceless e-commerce return queue. Back then,
              &ldquo;tech support&rdquo; meant waiting on hold for forty minutes. We thought:{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                why not just answer the phone?
              </span>
            </p>
            <p>
              Fifteen years later, we&apos;ve repaired thousands of laptops, sourced desktops for
              hundreds of small businesses, and helped neighborhood kids pick their first gaming PC
              for board exam celebrations. Most of our customers come back not because they have to
              &mdash; but because they know us by name. We know theirs too.
            </p>
            <p>
              Computers are personal. The laptop on your child&apos;s desk during a board exam, the
              billing desktop that runs your shop&apos;s register, the printer that has to work the
              morning of a deadline &mdash; these aren&apos;t just devices. They carry weight. We
              don&apos;t take that lightly.
            </p>
          </div>
        </motion.div>
      </section>

      {/* ============================================================ */}
      {/* VALUES                                                        */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
            What we stand for
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Four things we won&apos;t budge on.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            We&apos;ve been doing this long enough to know the difference between rules and
            principles. These are principles.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {VALUES.map((value, i) => {
            const Icon = value.icon;
            return (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-brand-accent/0 to-brand-accent/0 transition-all duration-500 group-hover:from-brand-accent/10 group-hover:to-brand/5" />
                <div className="relative">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 transition-colors group-hover:bg-white dark:bg-slate-700/60 dark:group-hover:bg-slate-800">
                    <Icon className="h-6 w-6 text-brand-accent" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {value.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* QUALITY POLICY                                                */}
      {/* From the back of the shop's business card. Imported from      */}
      {/* @/lib/seo (BUSINESS_QUALITY_POLICY) so it stays canonical.    */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-brand-accent/20 bg-brand-accent/5 p-8 sm:p-12"
        >
          <div className="flex items-start gap-4">
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-accent/10">
              <Award className="h-6 w-6 text-brand-accent" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
                Our quality policy
              </p>
              <blockquote className="mt-3 text-lg italic leading-relaxed text-slate-700 dark:text-slate-200 sm:text-xl">
                &ldquo;{BUSINESS_QUALITY_POLICY}&rdquo;
              </blockquote>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ============================================================ */}
      {/* STATS                                                         */}
      {/* ============================================================ */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 shadow-xl dark:border-slate-700/60 sm:p-12"
          >
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-brand-accent/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-brand/30 blur-3xl"
            />

            <div className="relative grid grid-cols-2 gap-6 text-center sm:grid-cols-4">
              {STATS.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                >
                  <p className="text-3xl font-bold text-white sm:text-4xl">{stat.value}</p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-300 sm:text-sm">
                    {stat.label}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* OWNER PORTRAIT (story sign-off)                              */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Image placeholder */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7 }}
            className="relative order-2 lg:order-1"
          >
            <div className="relative aspect-square overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand-accent to-brand-light shadow-2xl">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 80%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 50%)",
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 text-white">
                  <div className="rounded-full bg-white/20 p-7 backdrop-blur-md">
                    <Wrench className="h-20 w-20" />
                  </div>
                  <p className="text-sm font-medium uppercase tracking-widest opacity-90">
                    Photo coming soon
                  </p>
                </div>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="absolute -right-6 -top-6 -z-10 h-32 w-32 rounded-full bg-brand-accent/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-8 -left-8 -z-10 h-40 w-40 rounded-full bg-brand/20 blur-2xl"
            />
          </motion.div>

          {/* Sign-off copy */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="order-1 lg:order-2"
          >
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Meet the team
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Run by family. Serving family.
            </h2>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                The shop is a small team &mdash; just us, our families, and the occasional helper
                during festive rush. Every customer interaction touches one of three or four people,
                which is why we can keep our promises about response times and ownership.
              </p>
              <p>
                When you call, you&apos;re calling us. When you walk in, you&apos;re meeting us.
                That continuity is the whole point.
              </p>
            </div>
            <p className="mt-6 text-sm font-medium text-slate-900 dark:text-white">
              &mdash; Rahul Dixit
            </p>
          </motion.div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* VISIT                                                         */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-slate-200/60 bg-white/70 p-8 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/40 sm:p-12"
        >
          <div className="flex items-start gap-4">
            <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-accent/10">
              <MapPin className="h-6 w-6 text-brand-accent" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Come see us in person.
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                The shop is in Dombivli East, a few minutes from the railway station. No appointment
                needed &mdash; drop in any time we&apos;re open.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/60 bg-white/60 p-4 dark:border-slate-700/60 dark:bg-slate-900/40">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Address
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    Shop No. 1/A, Parshuram Bhuvan,
                    <br />
                    Patkarwada, Bhagat Singh Road,
                    <br />
                    Near Bank of India,
                    <br />
                    Dombivli East, Maharashtra 421201
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/60 bg-white/60 p-4 dark:border-slate-700/60 dark:bg-slate-900/40">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Hours
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    <span className="block">Mon: 10 AM &ndash; 1 PM</span>
                    <span className="block">
                      Tue&ndash;Sun: 10 AM &ndash; 2 PM, 5 PM &ndash; 9 PM
                    </span>
                    <span className="mt-2 block text-xs text-slate-500 dark:text-slate-400">
                      Closed daily 2&ndash;5 PM (lunch).
                    </span>
                  </p>
                </div>
              </div>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand-accent hover:underline"
              >
                <MapPin className="h-4 w-4" />
                Open in Google Maps
              </a>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ============================================================ */}
      {/* FINAL CTA                                                     */}
      {/* ============================================================ */}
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
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <Package className="h-3.5 w-3.5" />
              Ready when you are
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Let&apos;s talk about what you need.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              Whether it&apos;s a new laptop, a quick repair, or a desktop for the family &mdash;
              reach out and we&apos;ll walk through your options together.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-green-600/40"
              >
                <MessageCircle className="h-5 w-5" />
                WhatsApp us
              </a>
              <a
                href={`tel:${phone}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                <Phone className="h-5 w-5 text-brand-accent" />
                Call shop
              </a>
              <Link
                href="/inventory"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                Browse inventory
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
