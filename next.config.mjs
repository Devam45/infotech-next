import { contentSecurityPolicy } from "./content-security-policy.mjs";

/** Security headers (OWASP Secure Headers), sent on every response. */

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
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

  // Load the OpenTelemetry / Langfuse SDKs from node_modules at runtime
  // instead of bundling them (they pull in gRPC and Node built-ins).
  // (src/instrumentation.ts needs no flag since Next 15.)
  serverExternalPackages: ["@opentelemetry/sdk-node", "@langfuse/otel", "@langfuse/vercel-ai-sdk"],

  // ── Experimental ──────────────────────────────────────────────────────────
  experimental: {
    // Saving a new product can carry two photos of up to 0.5 MB (default: 1 MB).
    serverActions: { bodySizeLimit: "2mb" },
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
