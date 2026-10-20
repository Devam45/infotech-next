"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronDown, HelpCircle, Languages, MessageCircle, Sparkles } from "lucide-react";
import type { FaqCategoryId, FaqEntry } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { Markdown } from "@/components/public/chat/Markdown";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { whatsappUrl } from "@/lib/shop";
import { CATEGORY_ICONS } from "./faq-data";

export function FaqContent({ faqs, translated }: { faqs: FaqEntry[]; translated: boolean }) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;
  const waHref = whatsappUrl(shop.phone_mobile, t.wa.faq);

  // Group by category in canonical order; the server returns items sorted
  // by (category, sort_order), so each group is already in display order.
  const groups = useMemo(() => {
    const buckets = new Map<FaqCategoryId, FaqEntry[]>();
    for (const faq of faqs) buckets.set(faq.category, [...(buckets.get(faq.category) ?? []), faq]);
    return FAQ_CATEGORY_IDS.map((id) => ({ id, items: buckets.get(id) ?? [] })).filter(
      (g) => g.items.length > 0,
    );
  }, [faqs]);

  // Free-form questions go to the assistant, which searches the knowledge
  // base and these FAQs by meaning rather than by matching keywords.
  function ask(e: FormEvent) {
    e.preventDefault();
    openChat(question.trim() || undefined);
    setQuestion("");
  }

  return (
    <div className="relative">
      <section className="mx-auto max-w-4xl px-4 pb-10 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {t.faq.eyebrow}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-6 font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
        >
          {t.faq.titleLead}{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            {t.faq.titleAccent}
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {t.faq.subtitle}
        </motion.p>

        <form onSubmit={ask} className="group relative mt-8" role="search">
          <label htmlFor="faq-ask" className="sr-only">
            {t.faq.askLabel}
          </label>
          <div
            aria-hidden="true"
            className="absolute -inset-0.5 rounded-[1.1rem] bg-gradient-to-r from-brand/40 via-brand-accent/40 to-brand/40 opacity-0 blur transition-opacity group-focus-within:opacity-100"
          />
          <div className="relative flex items-center rounded-2xl border border-slate-200/60 bg-white/90 shadow-sm backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-800/80">
            <Sparkles className="ml-4 h-5 w-5 shrink-0 text-brand-accent" aria-hidden="true" />
            <input
              id="faq-ask"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.faq.askPlaceholder}
              maxLength={300}
              className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
            <button
              type="submit"
              className="m-2 inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand to-brand-light px-4 text-sm font-semibold text-white shadow-md shadow-brand/30"
            >
              {t.faq.askButton}
            </button>
          </div>
        </form>
        {translated && faqs.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            {t.contact.aiTranslated}
          </p>
        )}
      </section>

      {groups.length === 0 ? (
        <section className="mx-auto max-w-md px-4 pb-16 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t.faq.emptyTitle}
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">{t.faq.emptyBody}</p>
        </section>
      ) : (
        <>
          <nav aria-label={t.faq.jumpTo} className="mx-auto max-w-4xl px-4 pb-6 sm:px-6 lg:px-8">
            <ul className="flex flex-wrap gap-2">
              {groups.map(({ id }) => {
                const Icon = CATEGORY_ICONS[id];
                return (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200/60 bg-white/70 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-all hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-200"
                    >
                      <Icon className="h-4 w-4 text-brand-accent" aria-hidden="true" />
                      {t.faq.categories[id]}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
            {groups.map(({ id, items }) => {
              const Icon = CATEGORY_ICONS[id];
              return (
                <section key={id} id={id} className="scroll-mt-28 py-8">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-accent/10">
                      <Icon className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {t.faq.categories[id]}
                    </h2>
                  </div>
                  <div className="mt-6 space-y-3">
                    {items.map((item) => (
                      <details
                        key={item.id}
                        className="group rounded-2xl border border-slate-200/60 bg-white/70 backdrop-blur-md transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-slate-900 dark:text-white">
                          {item.question}
                          <ChevronDown
                            className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          <Markdown text={item.answer} />
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      <section className="mx-auto max-w-5xl px-4 pb-8 pt-4 sm:px-6 lg:px-8">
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
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t.faq.finalEyebrow}
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.faq.finalTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              {interpolate(t.faq.finalBody, { owner })}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <button
                type="button"
                onClick={() => openChat()}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 shadow-lg transition-all hover:scale-[1.03]"
              >
                <Sparkles className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                {t.common.askAi}
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.03]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t.faq.whatsapp}
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                {t.faq.allContact}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
