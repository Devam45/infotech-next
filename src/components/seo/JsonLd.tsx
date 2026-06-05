/**
 * Renders a JSON-LD <script> tag for structured data.
 *
 * JSON-LD is Google's preferred format for structured data (over Microdata
 * or RDFa). It lives in a <script type="application/ld+json"> tag in <head>
 * or anywhere in the body. Multiple JSON-LD blocks on the same page are
 * fine — each describes a different aspect of the content.
 *
 * Usage:
 *   <JsonLd data={getLocalBusinessJsonLd()} />
 *   <JsonLd data={{ "@type": "Product", ... }} />
 */

interface Props {
  data: Record<string, unknown> | Record<string, unknown>[];
}

export function JsonLd({ data }: Props) {
  return (
    <script
      type="application/ld+json"
      // dangerouslySetInnerHTML is the standard pattern for JSON-LD in Next.js;
      // React would otherwise text-encode the JSON. Safe here because we control
      // the data shape (no untrusted user input).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
