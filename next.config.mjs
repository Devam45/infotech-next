/**
 * Security headers (OWASP Secure Headers), sent on every response.
 *
 * The CSP allows only what the site really loads: its own origin, the
 * Supabase project (product images, admin sign-in), the Google Maps embed
 * on Contact, and Vercel's preview toolbar on preview deployments.
 * shortcut: script-src keeps 'unsafe-inline' because Next's inline
 * bootstrap scripts need a per-request nonce, which would make every page
 * dynamic; move to nonce + 'strict-dynamic' via middleware if XSS risk grows.
 */
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const preview = process.env.VERCEL_ENV === "preview";
const dev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${preview ? " https://vercel.live" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}${preview ? " https://vercel.live https://vercel.com" : ""}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabase.replace(/^https/, "wss")}${preview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
  `frame-src https://www.google.com${preview ? " https://vercel.live" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // The chat's voice input needs the microphone; nothing needs the rest.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── Security & hygiene ────────────────────────────────────────────────────
  poweredByHeader: false,
  compress: true,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  // ── Image optimization ────────────────────────────────────────────────────
  // `sharp` must be installed as a dependency for these to take effect.
  // Run: pnpm add sharp
  images: {
    // Serve WebP and AVIF in addition to the source format.
    // Browsers that support them get 30-60% smaller images automatically.
    formats: ["image/avif", "image/webp"],

    // Explicit device sizes so Next.js generates the right srcset breakpoints
    // for our 1-col / 2-col / 4-col product grid.
    deviceSizes: [390, 640, 768, 1024, 1280, 1440, 1920],
    imageSizes: [64, 128, 256, 384, 512],

    remotePatterns: [
      {
        protocol: "https",
        hostname: "bjhiusuyptgporclltut.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
        pathname: "/**",
      },
    ],
  },

  // ── Experimental ──────────────────────────────────────────────────────────
  experimental: {
    // Required on Next 14 for src/instrumentation.ts (Langfuse tracing).
    instrumentationHook: true,
    // Load the OpenTelemetry / Langfuse SDKs from node_modules at runtime
    // instead of bundling them (they pull in gRPC and Node built-ins).
    serverComponentsExternalPackages: [
      "@opentelemetry/sdk-node",
      "@langfuse/otel",
      "@langfuse/vercel-ai-sdk",
    ],
    staleTimes: {
      dynamic: 0,
      static: 180,
    },
    // Optimise package imports so only used icons/components are bundled.
    // Lucide-react ships 1000+ icons; without this, the whole lib is included.
    optimizePackageImports: ["lucide-react", "framer-motion", "@ai-sdk/react"],
  },
};

export default nextConfig;
