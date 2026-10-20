/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── Security & hygiene ────────────────────────────────────────────────────
  poweredByHeader: false,
  compress: true,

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
