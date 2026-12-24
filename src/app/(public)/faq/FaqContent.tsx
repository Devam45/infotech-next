"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Languages, Phone, Sparkles } from "lucide-react";
import type { FaqCategoryId, FaqEntry } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { FaqList } from "@/components/public/FaqList";
import { PageHead } from "@/components/public/PageHead";
import { PillTabs } from "@/components/public/ui/PillTabs";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { useShop } from "@/components/providers/ShopProvider";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { telUrl } from "@/lib/shop";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";

export function FaqContent({ faqs, translated }: { faqs: FaqEntry[]; translated: boolean }) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const [question, setQuestion] = useState("");
  const owner = shop.owner_name.split(" ")[0] ?? shop.owner_name;

  // Group by category in canonical order; the server returns items sorted
  // by (category, sort_order), so each group is already in display order.
  const groups = useMemo(() => {
    const buckets = new Map<FaqCategoryId, FaqEntry[]>();
    for (const faq of faqs) buckets.set(faq.category, [...(buckets.get(faq.category) ?? []), faq]);
    return FAQ_CATEGORY_IDS.map((id) => ({ id, items: buckets.get(id) ?? [] })).filter(
      (g) => g.items.length > 0,
    );
  }, [faqs]);

  // The tab of the group you are reading.
  const [reading, setReading] = useState<string | null>(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const watch = new IntersectionObserver(
      (seen) => {
        for (const { isIntersecting, target } of seen) if (isIntersecting) setReading(target.id);
      },
      { rootMargin: "-25% 0px -70% 0px" },
    );
    groups.forEach(({ id }) => watch.observe(document.getElementById(id)!));
    return () => watch.disconnect();
  }, [groups]);

  // Free-form questions go to the assistant, which searches the knowledge
  // base and these FAQs by meaning rather than by matching keywords.
  function ask(e: FormEvent) {
    e.preventDefault();
    openChat(question.trim() || undefined);
    setQuestion("");
  }

  return (
    <>
      <PageHead
        field="sky"
        title={`${t.faq.titleLead} ${t.faq.titleAccent}`}
        intro={t.faq.subtitle}
      >
        <form onSubmit={ask} className="mt-8 max-w-3xl" role="search">
          <label htmlFor="faq-ask" className="sr-only">
            {t.faq.askLabel}
          </label>
          <div className="flex items-center rounded-md bg-white p-1.5 text-[#2b0614] shadow-lift focus-within:shadow-[0_0_0_4px_#f7a600]">
            <input
              id="faq-ask"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.faq.askPlaceholder}
              maxLength={300}
              className="h-12 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-[#2b0614]/70 focus-visible:outline-none sm:px-4"
            />
            <button type="submit" className="btn min-h-12 bg-[#6e1536] px-4 text-white sm:px-6">
              <Sparkles aria-hidden="true" />
              {t.faq.askButton}
            </button>
          </div>
        </form>
        {translated && faqs.length > 0 && (
          <p className="mt-3 flex items-center gap-2">
            <Languages className="h-4 w-4" aria-hidden="true" />
            {t.contact.aiTranslated}
          </p>
        )}
      </PageHead>

      {groups.length === 0 ? (
        <section className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="painted font-display text-4xl">{t.faq.emptyTitle}</h2>
          <p className="mt-3 text-lg">{t.faq.emptyBody}</p>
        </section>
      ) : (
        <>
          <nav
            aria-label={t.faq.jumpTo}
            className="sticky top-[var(--head)] z-20 bg-stone px-4 py-3 sm:px-6 lg:px-8"
          >
            <div className="mx-auto max-w-5xl">
              <PillTabs
                label={t.faq.jumpTo}
                items={groups.map(({ id }) => ({
                  key: id,
                  label: t.faq.categories[id],
                  href: `#${id}`,
                }))}
                value={reading ?? groups[0]!.id}
              />
            </div>
          </nav>

          <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
            {groups.map(({ id, items }) => (
              <section key={id} id={id} className="scroll-mt-20 pt-10">
                <h2 className="painted mb-5 font-display text-[clamp(1.9rem,1.4rem+1.8vw,3rem)]">
                  {t.faq.categories[id]}
                </h2>
                <FaqList items={items} />
              </section>
            ))}
          </div>
        </>
      )}

      <ClosingCoupon
        title={t.faq.finalTitle}
        body={interpolate(t.faq.finalBody, { owner })}
        whatsappMessage={t.wa.faq}
        whatsappLabel={t.common.whatsappUs}
        third={{
          href: telUrl(shop.phone_mobile),
          label: t.fab.call,
          icon: <Phone aria-hidden="true" />,
        }}
      />
    </>
  );
}
