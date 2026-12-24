/**
 * Analytics event vocabulary, dependency-free so browser code can import
 * it without pulling Zod into public pages. Validation lives in
 * ./Analytics.ts.
 */

export const ANALYTICS_EVENT_NAMES = [
  "page_viewed",
  "chat_opened",
  "suggestion_clicked",
  "escalation_clicked",
  "product_opened_from_chat",
  "inventory_search",
  "voice_input_used",
  "language_switched",
] as const;
export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

/** Where on the site the event happened. */
export const ANALYTICS_SURFACES = [
  "chat",
  "fab",
  "header",
  "home",
  "inventory",
  "product",
  "repairs",
  "contact",
  "faq",
  "about",
  "gallery",
  "footer",
  "other",
] as const;
export type AnalyticsSurface = (typeof ANALYTICS_SURFACES)[number];

export const MAX_EVENTS_PER_BATCH = 20;
