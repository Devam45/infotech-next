import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { AnalyticsListener } from "@/components/analytics/AnalyticsListener";
import localFont from "next/font/local";
import { ThemeProvider } from "@/lib/theme-provider";
import { JsonLd } from "@/components/seo/JsonLd";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { publicDictionary } from "@/i18n/dictionaries";
import { LOCALE_META } from "@/i18n/config";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { OG_IMAGE_URL, SITE_URL, localBusinessJsonLd, siteDescription } from "@/infrastructure/seo";
import { env } from "@/infrastructure/env";
import { cn } from "@/lib/utils";
import "./globals.css";

// One face for everything: Anek, drawn for Latin and Devanagari together, so
// English, Hindi and Marathi look like one shop. Headings use its heavy, wide
// end. The files are cut down by fonts/slim.py; each loads only when the page
// has letters in its range, and globals.css joins the three as --font-sans.
const latin = localFont({
  src: "./fonts/anek-latin.woff2",
  weight: "400 800",
  variable: "--font-latin",
  declarations: [
    { prop: "font-stretch", value: "100% 110%" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});
const devanagari = localFont({
  src: "./fonts/anek-devanagari.woff2",
  weight: "400 800",
  variable: "--font-devanagari",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF",
    },
  ],
});
const rupee = localFont({
  src: "./fonts/anek-rupee.woff2",
  weight: "400 800",
  variable: "--font-rupee",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B9" }],
});

/**
 * Site-wide defaults. Pages override title/description via pageMetadata().
 * Everything shop-specific comes from the settings row; copy comes from
 * the visitor's language dictionary.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, { t, locale }] = await Promise.all([getShopSettings(), getI18n()]);
  const description = siteDescription(t, settings);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: settings.shop_name, template: `%s — ${settings.short_name}` },
    description,
    applicationName: settings.shop_name,
    authors: [{ name: settings.shop_name }],
    creator: settings.shop_name,
    publisher: settings.shop_name,
    referrer: "origin-when-cross-origin",
    formatDetection: { email: false, address: false, telephone: false },
    openGraph: {
      type: "website",
      locale: LOCALE_META[locale].tag.replace("-", "_"),
      url: SITE_URL,
      siteName: settings.shop_name,
      title: settings.shop_name,
      description,
      images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: settings.shop_name }],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.shop_name,
      description,
      images: [OG_IMAGE_URL],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: { icon: "/favicon.ico", apple: "/logo-iss.png" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#191930" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, { t, locale }] = await Promise.all([getShopSettings(), getI18n()]);
  const supabaseOrigin = new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin;
  // Set by the middleware on admin/login pages (strict script policy).
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={LOCALE_META[locale].tag} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Product images are served from Supabase storage: open the
            connection early to improve LCP on inventory pages. */}
        <link rel="preconnect" href={supabaseOrigin} />
        <link rel="dns-prefetch" href={supabaseOrigin} />
      </head>
      <body
        className={cn(latin.variable, devanagari.variable, rupee.variable, "font-sans antialiased")}
      >
        <JsonLd data={localBusinessJsonLd(settings, siteDescription(t, settings))} />
        {/* Skip-to-content — WCAG 2.1 SC 2.4.1 (Bypass Blocks). */}
        <a href="#main-content" className="skip-to-content">
          {t.common.skipToContent}
        </a>
        <ThemeProvider nonce={nonce}>
          <I18nProvider locale={locale} dictionary={publicDictionary(t)}>
            <ShopProvider settings={settings}>{children}</ShopProvider>
            <AnalyticsListener />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
