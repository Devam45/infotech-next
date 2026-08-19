import Link from "next/link";
import { PackageSearch, RotateCcw, MessageCircle } from "lucide-react";
import { waLink } from "@/lib/wa";

interface Props {
  searchTerm?: string;
}

export function EmptyState({ searchTerm }: Props) {
  const waUrl = waLink.inventoryNoResults(searchTerm);
  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <div className="relative mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20 backdrop-blur-md">
        <PackageSearch className="h-10 w-10 text-brand-accent" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 animate-pulse-soft rounded-full bg-brand-accent/10 blur-2xl"
        />
      </div>

      <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Nothing matched{searchTerm ? ` "${searchTerm}"` : " your filters"}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
        Try a different search, broaden your filters, or browse our full inventory. Or ping us on
        WhatsApp — chances are we can source what you need.
      </p>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:scale-[1.02] hover:shadow-lg dark:bg-white dark:text-slate-900"
        >
          <RotateCcw className="h-4 w-4" />
          Clear filters
        </Link>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/70 px-5 py-2.5 text-sm font-medium text-slate-700 backdrop-blur-sm transition-colors hover:border-green-500/40 hover:bg-white hover:text-green-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <MessageCircle className="h-4 w-4" />
          Ask on WhatsApp
        </a>
      </div>
    </div>
  );
}
