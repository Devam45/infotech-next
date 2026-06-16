/**
 * Centralized SEO configuration.
 *
 * Single source of truth for site identity, URLs, and structured-data
 * shapes. Every page imports from here so that swapping a domain or
 * updating business info only requires editing this file.
 */

import type { Metadata } from "next";

// ============================================================================
// SITE IDENTITY
// ============================================================================

/**
 * Production domain. Owned by Rahul Dixit; configured as a custom domain
 * in the Vercel project. The previous infotech-next.vercel.app URL still
 * works (Vercel keeps it active) but redirects to this canonical domain.
 */
export const SITE_URL = "https://infotechsys.in";
export const SITE_NAME = "Infotech Systems and Solutions";
export const SITE_SHORT_NAME = "Infotech Systems";
export const SITE_TAGLINE = "The Computer Shop";
export const SITE_DESCRIPTION =
  "Family-run computer shop in Dombivli East — authorized dealer for Dell, Acer, Asus, HP, Lenovo and Intel. Laptops, desktops, peripherals, and on-site repairs with over 15 years of trust.";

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

export const BUSINESS_PHONE_DISPLAY = "+91 98202 61344";
export const BUSINESS_PHONE_LANDLINE = "0251-2801545";
export const BUSINESS_EMAIL = "rjdixit@yahoo.com";

export const BUSINESS_ADDRESS = {
  street: "Shop No. 1/A, Parshuram Bhuvan, Patkarwada, Bhagat Singh Road, Near Bank of India",
  locality: "Dombivli East",
  region: "Maharashtra",
  postalCode: "421201",
  country: "IN",
};

export const BUSINESS_GEO = {
  latitude: 19.2183,
  longitude: 73.0864,
};

export const BUSINESS_QUALITY_POLICY =
  "We shall deliver defect-free products, services and solutions to meet the requirements of our external customers — the first time, every time.";

export const BUSINESS_BRAND_PARTNERS = ["Dell", "Acer", "Asus", "Intel", "Lenovo", "HP"] as const;

export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

// ============================================================================
// METADATA HELPER
// ============================================================================

interface MetadataOptions {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
}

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
    brand: BUSINESS_BRAND_PARTNERS.map((b) => ({ "@type": "Brand", name: b })),
    sameAs: [],
  };
}
