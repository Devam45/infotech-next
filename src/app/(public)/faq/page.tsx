import { container } from "@/infrastructure/container";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqContent } from "./FaqContent";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "FAQ — Hours, Repairs, Pricing & CCTV",
  description:
    "Common questions about our shop hours, repair turnaround, warranty, payment methods, and CCTV installations — answered.",
  path: "/faq",
});

/**
 * FAQPage JSON-LD: Schema.org structured data so Google can show
 * expandable Q&A as a rich result. Built fresh on every request
 * from the live database content (force-dynamic), so edits made
 * in /admin/faq propagate to Google on the next crawl without
 * a redeploy.
 */
function getFaqPageJsonLd(
  faqs: Array<{ question: string; answer: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export default async function FaqPage() {
  const faqs = await container.faqRepository.findAllPublished();

  return (
    <>
      {faqs.length > 0 && <JsonLd data={getFaqPageJsonLd(faqs)} />}
      <FaqContent faqs={faqs} />
    </>
  );
}
