/**
 * SEO builders — page metadata and LocalBusiness JSON-LD.
 *
 * Everything is derived at request time from the shop settings row and
 * the visitor's language, so changing the phone number or hours in
 * /admin/settings updates search snippets and structured data too.
 */

import type { Metadata } from "next";
import { env } from "@/infrastructure/env";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { LOCALES, LOCALE_META, localePath } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import type { Dictionary } from "@/i18n/dictionaries";
import type { ShopSettings, Weekday } from "@/ports/types";
import { WEEKDAYS } from "@/ports/types";
import { oneLineAddress, telUrl } from "@/lib/shop";

export const SITE_URL = env.SITE_URL;
export const OG_IMAGE_URL = `${SITE_URL}/og-image.jpg`;

/** Values interpolated into dictionary SEO templates. */
export function seoVars(s: ShopSettings): Record<string, string | number> {
  return {
    shop: s.shop_name,
    shortName: s.short_name,
    locality: s.address_locality,
    area: s.service_area || s.address_locality,
    brands: s.brand_partners.join(", "),
    owner: s.owner_name,
    year: s.founded_year,
  };
}

export function siteDescription(t: Dictionary, s: ShopSettings): string {
  return interpolate(t.meta.siteDescription, seoVars(s));
}

/** The page's address in every language, for search engines (hreflang). */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${localePath(l, path)}`])),
    "x-default": `${SITE_URL}${path}`,
  };
}

interface PageMetadataOptions {
  /** Title template from the dictionary; `{vars}` are filled from settings. */
  title: string;
  description: string;
  path: string;
  image?: string;
  /** Extra interpolation values (e.g. a product name). */
  vars?: Record<string, string | number>;
  noindex?: boolean;
}

/** Full metadata for a public page, localized and settings-driven. */
export async function pageMetadata(opts: PageMetadataOptions): Promise<Metadata> {
  const [settings, { locale }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = { ...seoVars(settings), ...opts.vars };
  const title = interpolate(opts.title, vars);
  const description = interpolate(opts.description, vars);
  const fullTitle = `${title} — ${settings.short_name}`;
  const url = `${SITE_URL}${localePath(locale, opts.path)}`;
  const image = opts.image ?? OG_IMAGE_URL;

  return {
    // Absolute: the root layout's title template would append the name again.
    title: { absolute: fullTitle },
    description,
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: url, languages: languageAlternates(opts.path) },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: settings.shop_name,
      images: [{ url: image, width: 1200, height: 630, alt: fullTitle }],
      locale: LOCALE_META[locale].tag.replace("-", "_"),
      type: "website",
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
    robots: opts.noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
        },
  };
}

const SCHEMA_DAY: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/** schema.org LocalBusiness built from the settings row. */
export function localBusinessJsonLd(s: ShopSettings, description: string) {
  const sameAs = [s.instagram_url, s.facebook_url].filter((u): u is string => Boolean(u));
  return {
    "@context": "https://schema.org",
    "@type": "ComputerStore",
    "@id": `${SITE_URL}#business`,
    name: s.shop_name,
    alternateName: s.short_name,
    description,
    url: SITE_URL,
    telephone: telUrl(s.phone_mobile).slice(4),
    ...(s.email ? { email: s.email } : {}),
    image: OG_IMAGE_URL,
    logo: `${SITE_URL}/logo-iss.png`,
    priceRange: "₹₹",
    foundingDate: String(s.founded_year),
    founder: { "@type": "Person", name: s.owner_name },
    address: {
      "@type": "PostalAddress",
      streetAddress: s.address_street,
      addressLocality: s.address_locality,
      addressRegion: s.address_region,
      postalCode: s.postal_code,
      addressCountry: s.country,
    },
    ...(s.latitude != null && s.longitude != null
      ? { geo: { "@type": "GeoCoordinates", latitude: s.latitude, longitude: s.longitude } }
      : {}),
    openingHoursSpecification: WEEKDAYS.flatMap((day) =>
      (s.weekly_hours[day] ?? []).map((w) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: SCHEMA_DAY[day],
        opens: w.open,
        closes: w.close,
      })),
    ),
    areaServed: { "@type": "City", name: s.service_area || s.address_locality },
    brand: s.brand_partners.map((b) => ({ "@type": "Brand", name: b })),
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${s.shop_name}, ${oneLineAddress(s)}`,
    )}`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}
