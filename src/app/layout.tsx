import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/lib/theme-provider";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  SITE_NAME,
  SITE_DESCRIPTION,
  SITE_URL,
  SITE_KEYWORDS,
  DEFAULT_OG_IMAGE,
  getLocalBusinessJsonLd,
} from "@/lib/seo";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

/**
 * Default metadata applied to every page that doesn't override it.
 * Per-page files export their own `metadata` or `generateMetadata` to
 * override these defaults (e.g. /about, /contact, /inventory/[id]).
 *
 * The title template `%s — Infotech Systems and Solutions` applies when
 * a child page sets a string title; Next will substitute %s with that.
 *
 * Keywords come from SITE_KEYWORDS in @/lib/seo so service-line changes
 * only need editing in one place.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  generator: "Next.js",
  keywords: [...SITE_KEYWORDS],
  referrer: "origin-when-cross-origin",
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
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
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to Supabase storage so product images start loading
            as soon as the browser parses the HTML, before JS executes.
            This directly improves LCP on inventory and product detail pages. */}
        <link rel="preconnect" href="https://bjhiusuyptgporclltut.supabase.co" />
        <link rel="dns-prefetch" href="https://bjhiusuyptgporclltut.supabase.co" />
      </head>
      <body className={cn(inter.variable, inter.className, "font-sans antialiased")}>
        <JsonLd data={getLocalBusinessJsonLd()} />
        {/* Skip-to-content — WCAG 2.1 SC 2.4.1 (Bypass Blocks).
            Visually hidden until focused by keyboard; jumps past the
            sticky nav directly to the main content landmark. */}
        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
