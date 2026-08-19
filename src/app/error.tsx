"use client";

/**
 * Global error boundary — INF-085.
 *
 * Placed at src/app/error.tsx — Next.js App Router renders this when
 * any Server Component in the tree throws an unhandled error.
 *
 * MUST be a Client Component ("use client") — Next.js requires this
 * because error.tsx wraps the segment in a React error boundary.
 *
 * Props from Next.js:
 *   error  — the thrown Error (may have a digest property for server logs)
 *   reset  — function that re-renders the segment (retry)
 *
 * Design: matches the public site's visual language. Gives the customer
 * two clear paths: retry (in case it was transient) or WhatsApp Rahul.
 * Does NOT show the raw error message to the customer — logged server-side.
 */

import { useEffect } from "react";
import { motion } from "framer-motion";
import { RefreshCw, MessageCircle } from "lucide-react";
import { BUSINESS_PHONE_DISPLAY } from "@/lib/seo";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    // Log to console in dev; swap for Sentry / Vercel Analytics in production
    console.error("[GlobalError]", error);
  }, [error]);

  const waUrl = `https://wa.me/${BUSINESS_PHONE_DISPLAY.replace(/\D/g, "")}?text=${encodeURIComponent(
    "Hi, I ran into an error on your website. Can you help?",
  )}`;

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-16 text-center">
      {/* Decorative background text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
      >
        <span className="text-[20rem] font-black leading-none text-brand/5 dark:text-brand-light/5">
          500
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-destructive/20 bg-destructive/5 px-4 py-1.5 text-xs font-medium text-destructive">
          <span className="relative inline-flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-destructive" />
          </span>
          Something went wrong
        </div>

        {/* Heading */}
        <h1 className="mb-3 text-4xl font-bold tracking-tight text-[rgb(var(--text-primary))] sm:text-5xl">
          Unexpected error.
        </h1>

        {/* Subtext */}
        <p className="mb-10 max-w-md text-base text-[rgb(var(--text-secondary))]">
          Something went wrong on our end. This has been logged and we&apos;ll look into it. Try
          again in a moment, or reach Rahul directly on WhatsApp.
        </p>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="flex flex-col items-center gap-3 sm:flex-row"
        >
          {/* Retry */}
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition-all hover:bg-brand/90 hover:shadow-lg hover:shadow-brand/30 dark:bg-brand-light dark:text-slate-900 dark:hover:bg-brand-light/90"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>

          {/* WhatsApp */}
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[rgb(var(--border-subtle))] bg-[rgb(var(--bg-surface))] px-6 py-3 text-sm font-semibold text-[rgb(var(--text-primary))] shadow-sm transition-all hover:border-green-500/40 hover:text-green-700 hover:shadow-md dark:hover:text-green-400"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp us
          </a>
        </motion.div>

        {/* Error digest for support reference (only shown if present) */}
        {error.digest && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-xs text-[rgb(var(--text-secondary))]"
          >
            Error reference:{" "}
            <code className="rounded bg-[rgb(var(--border-subtle))] px-1.5 py-0.5 font-mono text-[10px]">
              {error.digest}
            </code>
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}
