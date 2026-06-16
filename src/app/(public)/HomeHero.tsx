"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Wrench, Cpu, Printer } from "lucide-react";

const HEADLINE_WORDS = ["Computers.", "Repairs.", "Solutions."];

const containerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.18, delayChildren: 0.2 },
  },
};

const wordVariants = {
  hidden: { opacity: 0, y: 60, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const subtitleVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 1.0 } },
};

const ctaVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 1.3 } },
};

const badgeVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, delay: 1.6 } },
};

const SERVICES = [
  { icon: Cpu, label: "Laptops & Desktops" },
  { icon: Wrench, label: "Repairs & Service" },
  { icon: Printer, label: "Printers & Peripherals" },
];

export function HomeHero() {
  return (
    <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      {/* Eyebrow badge */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={badgeVariants}
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent dark:border-brand-accent/30 dark:bg-brand-accent/10"
      >
        <span className="relative inline-flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-accent opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-accent" />
        </span>
        Dombivli&apos;s trusted computer shop · since 2010
      </motion.div>

      {/* Kinetic headline */}
      <motion.h1
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="text-center text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl md:text-7xl lg:text-8xl"
      >
        {HEADLINE_WORDS.map((word, i) => (
          <motion.span
            key={i}
            variants={wordVariants}
            className={`inline-block ${i === HEADLINE_WORDS.length - 1 ? "bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent" : ""} ${i < HEADLINE_WORDS.length - 1 ? "mr-3 sm:mr-4 md:mr-5" : ""}`}
          >
            {word}
          </motion.span>
        ))}
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        initial="hidden"
        animate="visible"
        variants={subtitleVariants}
        className="mt-8 max-w-2xl text-center text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl"
      >
        Family-run shop in Dombivli East. Authorized dealer for Dell, Acer, Asus, HP, Lenovo and
        Intel — with on-site repairs you can trust.
      </motion.p>

      {/* CTAs */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={ctaVariants}
        className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:gap-4"
      >
        <Link
          href="/inventory"
          className="group inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white shadow-lg shadow-slate-900/20 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-slate-900/30 dark:bg-white dark:text-slate-900 dark:shadow-white/10"
        >
          Browse inventory
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/60 px-6 py-3 text-sm font-medium text-slate-700 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          Get in touch
        </Link>
      </motion.div>

      {/* Service chips */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={ctaVariants}
        className="mt-16 flex flex-wrap items-center justify-center gap-3"
      >
        {SERVICES.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.6 + i * 0.1 }}
              whileHover={{ y: -3, transition: { duration: 0.2 } }}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200/60 bg-white/60 px-4 py-2 text-sm text-slate-700 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-200"
            >
              <Icon className="h-4 w-4 text-brand-accent" />
              {s.label}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Scroll affordance */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.5, duration: 0.6 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="text-xs font-medium uppercase tracking-widest text-slate-400 dark:text-slate-500"
        >
          Scroll
        </motion.div>
      </motion.div>
    </div>
  );
}
