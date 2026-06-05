import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ } from "./faq-data";
import { FaqContent } from "./FaqContent";

export const metadata = buildMetadata({
  title: "FAQ — Hours, Repairs, Pricing & CCTV",
  description:
    "Common questions about our shop hours, repair turnaround, warranty, payment methods, and CCTV installations — answered.",
  path: "/faq",
});

/**
 * FAQPage JSON-LD: flattens the categorized FAQ data into a single
 * mainEntity array per schema.org/FAQPage convention. Each item is
 * a Question with an acceptedAnswer of type Answer.
 *
 * Google may use this to show an "expandable Q&A" rich result for
 * the FAQ page in search.
 */
function getFaqPageJsonLd() {
  const allQuestions = FAQ.flatMap((category) => category.items);

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: allQuestions.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export default function FaqPage() {
  return (
    <>
      <JsonLd data={getFaqPageJsonLd()} />
      <FaqContent />
    </>
  );
}
