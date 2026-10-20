"use client";

import Link from "next/link";
import { Camera, MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";

export function EmptyState({ isFiltered }: { isFiltered: boolean }) {
  const { t } = useI18n();
  const { openChat } = useChatController();

  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <div className="mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20 backdrop-blur-md">
        <Camera className="h-10 w-10 text-brand-accent" aria-hidden="true" />
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {isFiltered ? t.gallery.emptyFilteredTitle : t.gallery.emptyTitle}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
        {isFiltered ? t.gallery.emptyFilteredBody : t.gallery.emptyBody}
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isFiltered ? (
          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] dark:bg-white dark:text-slate-900"
          >
            {t.gallery.seeAll}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => openChat(t.gallery.askRepairPrompt)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-brand to-brand-light px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/30"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.gallery.askRepair}
          </button>
        )}
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/70 px-5 py-2.5 text-sm font-semibold text-slate-700 backdrop-blur-sm transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t.gallery.askUs}
        </Link>
      </div>
    </div>
  );
}
