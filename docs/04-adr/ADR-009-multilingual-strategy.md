# ADR-009: English + Hindi in v1, English-Primary Knowledge Base

**Status:** Accepted
**Date:** 2026-05

## Context

The shop's customer base in Kalyan, Maharashtra is bilingual in English and Hindi, with Marathi as the regional language. Supporting all three languages multiplies the work of authoring and maintaining a knowledge base.

## Decision

- **v1 languages:** English + Hindi
- **v1.5:** add Marathi
- **Knowledge base authoring:** primary in English, key documents translated to Hindi. Bot detects user language and prefers same-language chunks; falls back to English with translation if no Hindi chunk matches strongly.
- **UI text:** centralized in translation files; English + Hindi at launch.

## Alternatives Considered

1. **All three languages in v1**
   Rejected: authoring + testing burden triples; Marathi-speaking customers in Kalyan typically also speak Hindi.

2. **English only in v1**
   Rejected: misses a meaningful slice of the customer base; Hindi support is a stated business requirement.

3. **Auto-translate knowledge base via LLM at ingest time**
   Considered: a reasonable v1.5 enhancement. For v1 we prefer hand-authored Hindi for the most-used 10 documents to ensure quality.

## Consequences

**Positive**

- Realistic scope for v1
- Quality stays high in supported languages
- Marathi is a clear v1.5 addition, not a "maybe someday"

**Negative**

- Marathi-only-speaking customers (rare in Kalyan, but exist) underserved at launch
- Two languages still doubles testing

## Update, December 2026: an address per language

Hindi and Marathi pages now have their own addresses (`/hi/…`, `/mr/…`), so search engines can list them; before, the language lived only in a cookie, which search engines don't send. English keeps the plain addresses, and links inside the site stay plain: the cookie keeps the visitor's language. The middleware shows the same page for all three addresses, every page names its other languages (`hreflang`) and the sitemap lists them. Admin, login and API addresses have no language version.
