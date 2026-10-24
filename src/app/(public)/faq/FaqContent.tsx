"use client";

import { PageLaptop } from "@/components/public/table/PageLaptop";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronDown, HelpCircle, Languages, MessageCircle, Phone, Sparkles } from "lucide-react";
import type { FaqCategoryId, FaqEntry } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { Markdown } from "@/components/public/chat/Markdown";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { telUrl, whatsappUrl } from "@/lib/shop";
import { CATEGORY_ICONS } from "./faq-data";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";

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
    <div className="wall-violet relative">
      <section className="mx-auto flex max-w-6xl items-center gap-10 px-4 pb-10 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="min-w-0 flex-1">
          <h1 className="enter font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
            {t.faq.titleLead} {t.faq.titleAccent}
          </h1>
          <motion.p
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft"
          >
            {t.faq.subtitle}
          </motion.p>

          <form onSubmit={ask} className="group relative mt-8" role="search">
            <label htmlFor="faq-ask" className="sr-only">
              {t.faq.askLabel}
            </label>
            <div
              aria-hidden="true"
              className="absolute -inset-0.5 rounded-2xl bg-brand opacity-0 blur transition-opacity group-focus-within:opacity-100"
            />
            <div className="relative flex items-center rounded-2xl border border-line/70 bg-paper shadow-soft">
              <Sparkles className="ml-4 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <input
                id="faq-ask"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.faq.askPlaceholder}
                maxLength={300}
                className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-ink-soft"
              />
              <button
                type="submit"
                className="m-2 inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-[15px] font-semibold text-brand-ink"
              >
                {t.faq.askButton}
              </button>
            </div>
          </form>
          {translated && faqs.length > 0 && (
            <p className="mt-3 inline-flex items-center gap-1 text-[13px] text-ink-soft">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {t.contact.aiTranslated}
            </p>
          )}
        </div>
        <PageLaptop hue="violet" title={t.hero.askLabel} description={t.hero.askHint} />
      </section>

      {groups.length === 0 ? (
        <section className="rise mx-auto max-w-md px-4 pb-16 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">{t.faq.emptyTitle}</h2>
          <p className="mt-3 text-base text-ink-soft">{t.faq.emptyBody}</p>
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
                      className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-paper px-4 py-2 text-[15px] font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
                    >
                      <Icon className="h-4 w-4 text-brand" aria-hidden="true" />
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
                <section key={id} id={id} className="rise scroll-mt-28 py-8">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10">
                      <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                      {t.faq.categories[id]}
                    </h2>
                  </div>
                  <div className="mt-6 space-y-3">
                    {items.map((item) => (
                      <details
                        key={item.id}
                        className="rise group rounded-2xl border border-line/70 bg-paper shadow-soft transition-colors hover:bg-sheet"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-ink">
                          {item.question}
                          <ChevronDown
                            className="h-5 w-5 shrink-0 text-ink-soft transition-transform duration-200 group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="px-5 pb-5 text-base leading-relaxed text-ink-soft">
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

      <ClosingCoupon
        title={t.faq.finalTitle}
        body={t.faq.finalBody}
        whatsappMessage={t.wa.faq}
        whatsappLabel={t.common.whatsappUs}
        third={{
          href: telUrl(shop.phone_mobile),
          label: t.fab.call,
          icon: <Phone className="h-5 w-5" aria-hidden="true" />,
        }}
      />
    </div>
  );
}
