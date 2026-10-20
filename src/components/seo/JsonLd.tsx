/**
 * Renders a JSON-LD <script> tag for structured data.
 *
 * Values include owner-edited settings, so `<` is escaped: a string like
 * "</script>" can then never terminate the tag early.
 *
 * Usage:
 *   <JsonLd data={localBusinessJsonLd(settings, description)} />
 */

interface Props {
  data: Record<string, unknown> | Record<string, unknown>[];
}

export function JsonLd({ data }: Props) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
