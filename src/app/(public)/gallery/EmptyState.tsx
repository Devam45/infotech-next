import Link from "next/link";
import { Camera, MessageCircle } from "lucide-react";

interface Props {
  isFiltered: boolean;
}

export function EmptyState({ isFiltered }: Props) {
  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <div className="relative mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20 backdrop-blur-md">
        <Camera className="h-10 w-10 text-brand-accent" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 animate-pulse-soft rounded-full bg-brand-accent/10 blur-2xl"
        />
      </div>

      <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {isFiltered ? "Nothing to show in this category yet" : "Gallery coming soon"}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
        {isFiltered
          ? "We haven't posted before/after shots for this category yet. Check back soon or browse our other work."
          : "We're putting together a before/after showcase of recent repairs. In the meantime, ask us about your specific repair on WhatsApp — we'll show you examples."}
      </p>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isFiltered && (
          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:scale-[1.02] dark:bg-white dark:text-slate-900"
          >
            See all repairs
          </Link>
        )}
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/70 px-5 py-2.5 text-sm font-medium text-slate-700 backdrop-blur-sm transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
        >
          <MessageCircle className="h-4 w-4" />
          Ask us
        </Link>
      </div>
    </div>
  );
}
