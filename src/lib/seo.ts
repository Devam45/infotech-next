/**
 * Centralized SEO configuration.
 *
 * Single source of truth for site identity, URLs, and structured-data
 * shapes. Every page imports from here so that swapping a domain or
 * updating business info only requires editing this file.
 *
 * If/when we get a custom domain (e.g. infotechsystems.in), change
 * SITE_URL and the LocalBusiness @id below — that's the only edit
 * needed across the codebase.
 */

import type { Metadata } from "next";

// ============================================================================
// SITE IDENTITY
// ============================================================================

export const SITE_URL = "https://infotech-next.vercel.app";
export const SITE_NAME = "Infotech Systems and Solutions";
export const SITE_SHORT_NAME = "Infotech Systems";
export const SITE_TAGLINE = "The Computer Shop";
export const SITE_DESCRIPTION =
  "Family-run computer shop in Dombivli East — authorized dealer for Dell, Acer, Asus, HP, Lenovo and Intel. Laptops, desktops, peripherals, and on-site repairs with over 15 years of trust.";

/**
 * Single source of truth for SEO keywords (used by root layout metadata).
 * Update here when adding/removing service or product lines.
 *
 * Note: CCTV-related keywords intentionally omitted — the shop no longer
 * focuses on CCTV installations. If that changes, add them back here.
 */
export const SITE_KEYWORDS = [
  "computer shop Dombivli East",
  "laptop dealer Dombivli",
  "desktop dealer Dombivli East",
  "computer peripherals Dombivli",
  "laptop repair Dombivli",
  "printer repair Dombivli",
  "authorized Dell dealer Dombivli",
  "authorized HP dealer Dombivli",
  "Lenovo dealer Dombivli East",
  "Acer Asus dealer Dombivli",
];

// ============================================================================
// BUSINESS IDENTITY
// ============================================================================

export const BUSINESS_OWNER_NAME = "Rahul Dixit";
export const BUSINESS_FOUNDED_YEAR = 2010;

export const BUSINESS_PHONE_DISPLAY = "+91 98202 61344"; // mobile (Rahul Dixit, primary)
export const BUSINESS_PHONE_LANDLINE = "0251-2801545"; // shop landline (secondary, per business card)

/**
 * Owner-facing email shown on the public site (mailto links, contact page).
 *
 * Note: system-generated emails (Resend sender, error alerts) use a
 * different internal address configured via env. This constant is only
 * for what visitors see on the public site.
 */
export const BUSINESS_EMAIL = "rjdixit@yahoo.com";

export const BUSINESS_ADDRESS = {
  street: "Shop No. 1/A, Parshuram Bhuvan, Patkarwada, Bhagat Singh Road, Near Bank of India",
  locality: "Dombivli East",
  region: "Maharashtra",
  postalCode: "421201",
  country: "IN",
};

// Approximate coordinates for Dombivli East. Refine with exact lat/lng
// from Google Maps if needed (right-click on the shop pin → coordinates).
export const BUSINESS_GEO = {
  latitude: 19.2183,
  longitude: 73.0864,
};

/**
 * Quality policy lifted from the shop's business card.
 *
 * The card actually reads "detect-free" — clearly a typo for "defect-free".
 * The corrected version is used on the website (the card itself stays as-is
 * as a physical artifact; the web copy is the brand's actual voice).
 *
 * Used as the LocalBusiness slogan in JSON-LD and on the About page.
 */
export const BUSINESS_QUALITY_POLICY =
  "We shall deliver defect-free products, services and solutions to meet the requirements of our external customers — the first time, every time.";

/**
 * Authorized brand partners shown on the back of the shop's business card.
 * Used in the HomePartners section and in LocalBusiness JSON-LD as brand
 * relationships. Order matches the card layout (top row, then bottom row).
 */
export const BUSINESS_BRAND_PARTNERS = ["Dell", "Acer", "Asus", "Intel", "Lenovo", "HP"] as const;

// Default Open Graph image (1200x630 recommended). Replace public/og-image.png
// with a real branded image — until then, the SVG fallback in step 6 ships.
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

// ============================================================================
// METADATA HELPER
// ============================================================================

interface MetadataOptions {
  title: string;
  description: string;
  path: string; // e.g. "/about", "/inventory/abc-123"
  ogImage?: string; // optional override; defaults to DEFAULT_OG_IMAGE
}

/**
 * Build a Next.js Metadata object with consistent OG/Twitter/canonical
 * defaults. Use this in every page.tsx via `export const metadata = ...`
 * (or via generateMetadata for dynamic routes).
 *
 * The title gets the site name suffixed automatically so we don't have
 * to remember to add it everywhere. Page-specific title comes first.
 */
export function buildMetadata({ title, description, path, ogImage }: MetadataOptions): Metadata {
  const fullTitle = `${title} — ${SITE_SHORT_NAME}`;
  const url = `${SITE_URL}${path}`;
  const image = ogImage ?? DEFAULT_OG_IMAGE;

  return {
    title: fullTitle,
    description,
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      images: [{ url: image, width: 1200, height: 630, alt: fullTitle }],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

// ============================================================================
// LOCAL BUSINESS JSON-LD
// ============================================================================

/**
 * Returns the LocalBusiness JSON-LD object for the site as a whole.
 * Renders in the root layout so it appears on every page — that way
 * Google can pick up business identity regardless of which page
 * a crawler lands on first.
 *
 * Schema.org reference: https://schema.org/LocalBusiness
 *
 * Hours encoding (per Schema.org OpeningHoursSpecification):
 *   - Monday is a half-day (10:00–13:00, then closed)
 *   - Tuesday through Sunday are 10:00–14:00 and 17:00–21:00 split shifts
 *   - The closed 14:00–17:00 lunch break is implicit (two ranges instead of one)
 */
export function getLocalBusinessJsonLd() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}#business`,
    name: SITE_NAME,
    alternateName: SITE_SHORT_NAME,
    slogan: BUSINESS_QUALITY_POLICY,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    telephone: phone || BUSINESS_PHONE_DISPLAY,
    email: BUSINESS_EMAIL,
    image: DEFAULT_OG_IMAGE,
    priceRange: "₹₹",
    foundingDate: `${BUSINESS_FOUNDED_YEAR}-01-01`,
    founder: {
      "@type": "Person",
      name: BUSINESS_OWNER_NAME,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS_ADDRESS.street,
      addressLocality: BUSINESS_ADDRESS.locality,
      addressRegion: BUSINESS_ADDRESS.region,
      postalCode: BUSINESS_ADDRESS.postalCode,
      addressCountry: BUSINESS_ADDRESS.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: BUSINESS_GEO.latitude,
      longitude: BUSINESS_GEO.longitude,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "10:00",
        closes: "13:00",
      },
      ...["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].flatMap((day) => [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: day,
          opens: "10:00",
          closes: "14:00",
        },
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: day,
          opens: "17:00",
          closes: "21:00",
        },
      ]),
    ],
    areaServed: {
      "@type": "City",
      name: "Dombivli",
    },
    /**
     * Brand partners from the business card back. Helps Google understand
     * which OEMs we're authorized for, which can surface in the knowledge
     * panel and in shopping-related searches.
     */
    brand: BUSINESS_BRAND_PARTNERS.map((b) => ({ "@type": "Brand", name: b })),
    sameAs: [
      // Add Instagram / Facebook URLs here when you have them
    ],
  };
}
