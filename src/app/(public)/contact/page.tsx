import { container } from "@/infrastructure/container";
import { pageMetadata } from "@/infrastructure/seo";
import { translateTexts } from "@/infrastructure/translation";
import { getI18n } from "@/i18n/server";
import { logger } from "@/lib/logger";
import { ContactContent, type FaqTeaserItem } from "./ContactContent";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.contact.title,
    description: t.meta.contact.description,
    path: "/contact",
  });
}

export const dynamic = "force-dynamic";

const TEASER_COUNT = 3;

/** First few published FAQs, translated for the visitor's language. */
async function loadFaqTeaser(): Promise<{ items: FaqTeaserItem[]; translated: boolean }> {
  const { locale } = await getI18n();
  try {
    const faqs = (await container.faqRepository.findAllPublished()).slice(0, TEASER_COUNT);
    const texts = faqs.flatMap((f) => [f.question, f.answer]);
    const out = await translateTexts(texts, locale);
    return {
      items: faqs.map((f, i) => ({ id: f.id, question: out[i * 2]!, answer: out[i * 2 + 1]! })),
      translated: locale !== "en",
    };
  } catch (err) {
    logger.warn("contact FAQ teaser unavailable", {
      err: err instanceof Error ? err.message : String(err),
    });
    return { items: [], translated: false };
  }
}

export default async function ContactPage() {
  const faq = await loadFaqTeaser();
  return <ContactContent faqs={faq.items} faqsTranslated={faq.translated} />;
}
