"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Camera, Cpu, Sparkles, Wrench } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

const containerVariants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.16, delayChildren: 0.15 } },
};

const wordVariants = {
  hidden: { opacity: 0, y: 48, filter: "blur(10px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};

const fadeUp = (delay: number) => ({
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay, ease: EASE } },
});

const CHIP_ICONS = [Cpu, Wrench, Camera];

export function HomeHero() {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const vars = {
    locality: shop.address_locality,
    year: shop.founded_year,
    brands: shop.brand_partners.join(", "),
  };
  const words = t.hero.words;

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    openChat(q || undefined);
    setQuestion("");
  }

  return (
    <section className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col items-center justify-center px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeUp(0.05)}
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-accent/25 bg-white/60 px-4 py-1.5 text-xs font-medium text-brand-accent shadow-sm backdrop-blur-md dark:bg-brand-accent/10"
      >
        <span className="relative inline-flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-accent opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-accent" />
        </span>
        {interpolate(t.hero.eyebrow, vars)}
      </motion.div>

      <motion.h1
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="text-balance text-center font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl md:text-7xl lg:text-8xl"
      >
        {words.map((word, i) => (
          <motion.span
            key={word}
            variants={wordVariants}
            className={`inline-block ${
              i === words.length - 1
                ? "animate-gradient-x bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-[length:200%_auto] bg-clip-text pb-2 text-transparent"
                : "mr-3 sm:mr-4 md:mr-5"
            }`}
          >
            {word}
          </motion.span>
        ))}
      </motion.h1>

      <motion.p
        initial="hidden"
        animate="visible"
        variants={fadeUp(0.75)}
        className="mt-6 max-w-2xl text-balance text-center text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl"
      >
        {interpolate(t.hero.subtitle, vars)}
      </motion.p>

      {/* AI prompt bar — opens the assistant with the question already sent */}
      <motion.form
        initial="hidden"
        animate="visible"
        variants={fadeUp(0.95)}
        onSubmit={ask}
        className="group relative mt-10 w-full max-w-2xl"
        role="search"
      >
        <div
          aria-hidden="true"
          className="absolute -inset-0.5 rounded-[1.4rem] bg-gradient-to-r from-brand via-brand-accent to-brand opacity-40 blur-md transition-opacity duration-500 group-focus-within:opacity-80"
        />
        <div className="relative flex items-center gap-2 rounded-[1.3rem] border border-white/60 bg-white/90 p-2 pl-4 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-900/90">
          <Sparkles className="h-5 w-5 shrink-0 text-brand-accent" aria-hidden="true" />
          <label htmlFor="hero-ask" className="sr-only">
            {t.hero.askLabel}
          </label>
          <input
            id="hero-ask"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.hero.askPlaceholder}
            maxLength={300}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand to-brand-light px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/30 transition-transform hover:scale-[1.03]"
          >
            {t.hero.askButton}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {t.hero.examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => openChat(example)}
              data-track="suggestion_clicked"
              className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-xs text-slate-600 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-brand-accent/50 hover:text-brand-accent dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300"
            >
              {example}
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
          {t.hero.askHint}
        </p>
      </motion.form>

      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeUp(1.1)}
        className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:gap-4"
      >
        <Link
          href="/inventory"
          className="group inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition-all hover:scale-[1.02] hover:shadow-xl dark:bg-white dark:text-slate-900"
        >
          {t.hero.browse}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/60 px-6 py-3 text-sm font-semibold text-slate-700 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {t.hero.contact}
        </Link>
      </motion.div>

      <motion.ul
        initial="hidden"
        animate="visible"
        variants={fadeUp(1.25)}
        className="mt-12 flex flex-wrap items-center justify-center gap-3"
      >
        {t.hero.chips.map((label, i) => {
          const Icon = CHIP_ICONS[i % CHIP_ICONS.length]!;
          return (
            <li
              key={label}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200/60 bg-white/60 px-4 py-2 text-sm text-slate-700 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-200"
            >
              <Icon className="h-4 w-4 text-brand-accent" aria-hidden="true" />
              {label}
            </li>
          );
        })}
      </motion.ul>
    </section>
  );
}
