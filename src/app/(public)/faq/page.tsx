import { container } from "@/infrastructure/container";
import { pageMetadata } from "@/infrastructure/seo";
import { translateTexts } from "@/infrastructure/translation";
import { getI18n } from "@/i18n/server";
import { JsonLd } from "@/components/seo/JsonLd";
import type { FaqEntry } from "@/ports/types";
import { FaqContent } from "./FaqContent";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.faq.title,
    description: t.meta.faq.description,
    path: "/faq",
  });
}

/** Published FAQs, translated by AI (and cached) for Hindi/Marathi visitors. */
async function loadFaqs(): Promise<FaqEntry[]> {
  const { locale } = await getI18n();
  const faqs = await container.faqRepository.findAllPublished();
  const translated = await translateTexts(
    faqs.flatMap((f) => [f.question, f.answer]),
    locale,
  );
  return faqs.map((f, i) => ({
    ...f,
    question: translated[i * 2]!,
    answer: translated[i * 2 + 1]!,
  }));
}

export default async function FaqPage() {
  const faqs = await loadFaqs();
  const { locale } = await getI18n();

  // FAQPage structured data, rebuilt per request from live content.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <>
      {faqs.length > 0 && <JsonLd data={jsonLd} />}
      <FaqContent faqs={faqs} translated={locale !== "en"} />
    </>
  );
}
