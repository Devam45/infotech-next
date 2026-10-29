import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { AnalyticsListener } from "@/components/analytics/AnalyticsListener";
import { Bricolage_Grotesque, Hind } from "next/font/google";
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

// Bricolage Grotesque for display (shop-sign character, Latin) and Hind for
// text, which covers Latin and Devanagari in one family, so English, Hindi
// and Marathi share a body voice. Devanagari headings fall through to Hind.
// `subsets` only picks what is preloaded; latin-ext and Devanagari still load
// on demand (unicode-range) on pages that use them.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});
const sans = Hind({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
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
    { media: "(prefers-color-scheme: light)", color: "#f4f2f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0c14" },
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
    <html lang={LOCALE_META[locale].tag} suppressHydrationWarning>
      <head>
        {/* Product images are served from Supabase storage: open the
            connection early to improve LCP on inventory pages. */}
        <link rel="preconnect" href={supabaseOrigin} />
        <link rel="dns-prefetch" href={supabaseOrigin} />
      </head>
      <body className={cn(sans.variable, display.variable, "font-sans antialiased")}>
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
