/**
 * WhatsApp deeplink builder — INF-083.
 *
 * Centralizes all wa.me URL construction so that:
 *   1. Phone number formatting is consistent everywhere.
 *   2. Each page context gets a specific, relevant prefilled message
 *      rather than a generic "Hi, I have a question."
 *   3. Message copy lives in one file — easy to update.
 *
 * Usage:
 *   import { waLink } from "@/lib/wa";
 *   const url = waLink.general();
 *   const url = waLink.product("Dell Inspiron 14", "Dell");
 *   const url = waLink.repair("laptop");
 *
 * All functions read NEXT_PUBLIC_BUSINESS_PHONE from process.env.
 * Safe to call on the server and client.
 */

const phone = (): string => (process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "").replace(/\D/g, "");

const build = (message: string): string =>
  `https://wa.me/${phone()}?text=${encodeURIComponent(message)}`;

export const waLink = {
  /** Generic fallback — used by the FAB and anywhere without context */
  general: () => build("Hi, I have a question."),

  /** Home page CTA and footer */
  home: () => build("Hi! I'd like to know more about Infotech Systems in Dombivli East."),

  /** Contact page — customer explicitly wants to reach out */
  contact: () => build("Hi! I'd like to get in touch with Infotech Systems."),

  /** Product page — customer is interested in a specific product */
  product: (name: string, brand?: string | null) =>
    build(
      `Hi! I'm interested in the ${brand ? `${brand} ` : ""}${name}. Can you share availability and pricing?`,
    ),

  /** Inventory page — no results found, customer wants to ask */
  inventoryNoResults: (searchTerm?: string) =>
    build(
      searchTerm
        ? `Hi! I searched for "${searchTerm}" on your website but didn't find what I need. Can you help me source it?`
        : "Hi! I couldn't find what I was looking for on your website. Can you help?",
    ),

  /** Repair enquiry from any page */
  repair: (deviceType?: string) =>
    build(
      deviceType
        ? `Hi! I need help with a ${deviceType} repair. Can I bring it in?`
        : "Hi! I need to get a device repaired. Can I bring it in?",
    ),

  /** Gallery page — customer wants to discuss before/after work */
  gallery: () => build("Hi! I saw your repair gallery. I'd like to discuss getting a repair done."),

  /** FAQ page — question not answered in the FAQ */
  faqFallback: () => build("Hi! I have a question that wasn't answered in your FAQ."),

  /** About page — customer wants to learn more or visit */
  about: () => build("Hi! I'd like to know more about Infotech Systems and what you offer."),

  /** Error page — customer hit a site error */
  errorFallback: () => build("Hi, I ran into an error on your website. Can you help?"),

  /** 404 page — customer got lost */
  notFound: () => build("Hi! I was looking for something on your website but couldn't find it."),
};
