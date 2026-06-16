"use client";

import { useState, useMemo, useDeferredValue } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, X, ChevronDown, MessageCircle, HelpCircle } from "lucide-react";
import type { FaqEntry, FaqCategoryId } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { CATEGORY_META } from "./faq-data";

interface Props {
  faqs: FaqEntry[];
}

export function FaqContent({ faqs }: Props) {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi! I have a question that's not in your FAQ.")}`;

  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);

  // Group flat FAQ list by category, preserving the canonical category order.
  // Server returns items already sorted by (category, sort_order) so within
  // each group, items are already in display order.
  //
  // Note: `cctv` bucket is retained even though CCTV is no longer a headline
  // service — the category id stays in FaqCategoryId so legacy/occasional
  // CCTV FAQs can still be authored and rendered. Empty buckets are filtered
  // out from display by the `filter((cat) => cat.items.length > 0)` below.
  const grouped = useMemo(() => {
    const buckets: Record<FaqCategoryId, FaqEntry[]> = {
      hours: [],
      repairs: [],
      products: [],
      cctv: [],
      payments: [],
    };
    for (const faq of faqs) {
      buckets[faq.category].push(faq);
    }
    return buckets;
  }, [faqs]);

  // Filter by search query (matches question OR answer text).
  const filteredCategories = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();

    return FAQ_CATEGORY_IDS.map((catId) => {
      const items = grouped[catId];
      const filtered = query
        ? items.filter(
            (item) =>
              item.question.toLowerCase().includes(query) ||
              item.answer.toLowerCase().includes(query),
          )
        : items;
      return { catId, items: filtered };
    }).filter((cat) => cat.items.length > 0);
  }, [deferredSearch, grouped]);

  const totalResults = filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0);
  const totalQuestions = faqs.length;
  const isSearching = deferredSearch.trim().length > 0;

  // No FAQs published yet — graceful empty state.
  if (faqs.length === 0) {
    return (
      <div className="relative">
        <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="text-center">
            <div className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20">
              <HelpCircle className="h-8 w-8 text-brand-accent" />
            </div>
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              FAQ coming soon
            </h1>
            <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-400">
              We&apos;re putting together answers to the most common questions. In the meantime,
              message us on WhatsApp &mdash; we&apos;ll answer directly.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03]"
            >
              <MessageCircle className="h-5 w-5" />
              WhatsApp us
            </a>
          </div>
        </section>
      </div>
    );
  }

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
          <HelpCircle className="h-3.5 w-3.5" />
          Frequently asked
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-6 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
        >
          Questions,{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            answered.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          Everything customers most often ask us &mdash; about hours, repairs, pricing, and
          payments. If yours isn&apos;t here, ping us on WhatsApp and we&apos;ll add it.
        </motion.p>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="relative mt-8"
        >
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search questions..."
            className="h-14 w-full rounded-2xl border border-slate-200/60 bg-white/80 pl-12 pr-12 text-base shadow-sm backdrop-blur-md placeholder:text-slate-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-white"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </motion.div>

        {isSearching && (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {totalResults === 0
              ? `No questions match "${deferredSearch}"`
              : `${totalResults} of ${totalQuestions} ${totalResults === 1 ? "question" : "questions"} match "${deferredSearch}"`}
          </p>
        )}
      </section>

      {/* JUMP NAV (only when not searching) */}
      {!isSearching && (
        <section className="mx-auto max-w-4xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2">
            {filteredCategories.map(({ catId }) => {
              const meta = CATEGORY_META[catId];
              const Icon = meta.icon;
              return (
                <a
                  key={catId}
                  href={`#${catId}`}
                  className="group inline-flex items-center gap-2 rounded-full border border-slate-200/60 bg-white/70 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-all hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-200"
                >
                  <Icon className="h-4 w-4 text-brand-accent" />
                  {meta.label}
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
        {filteredCategories.length === 0 ? (
          <div className="mx-auto mt-12 max-w-md text-center">
            <div className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20">
              <Search className="h-8 w-8 text-brand-accent" />
            </div>
            <h2 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
              Nothing matched your search
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Try a different keyword, or ping us on WhatsApp and we&apos;ll answer directly.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:scale-[1.02]"
            >
              <MessageCircle className="h-4 w-4" />
              Ask on WhatsApp
            </a>
          </div>
        ) : (
          filteredCategories.map(({ catId, items }) => {
            const meta = CATEGORY_META[catId];
            const CatIcon = meta.icon;
            return (
              <motion.section
                key={catId}
                id={catId}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5 }}
                className="scroll-mt-24 py-10 first:pt-4"
              >
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-accent/10">
                    <CatIcon className="h-5 w-5 text-brand-accent" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {meta.label}
                  </h2>
                </div>

                <div className="mt-6 space-y-3">
                  {items.map((item) => (
                    <details
                      key={item.id}
                      className="group rounded-2xl border border-slate-200/60 bg-white/70 backdrop-blur-md transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
                      open={isSearching}
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-slate-900 dark:text-white">
                        {item.question}
                        <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      <div className="whitespace-pre-wrap px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.answer}
                      </div>
                    </details>
                  ))}
                </div>
              </motion.section>
            );
          })
        )}
      </div>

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
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <HelpCircle className="h-3.5 w-3.5" />
              Still curious?
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Didn&apos;t find your answer?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              Every customer&apos;s situation is a little different. WhatsApp us with your specific
              question &mdash; we&apos;ll answer directly and add common ones to this page.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03]"
              >
                <MessageCircle className="h-5 w-5" />
                WhatsApp us
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                See all contact methods
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
