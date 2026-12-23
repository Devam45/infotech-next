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
      <div className="mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-brand/10">
        <Camera className="h-10 w-10 text-brand" aria-hidden="true" />
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink">
        {isFiltered ? t.gallery.emptyFilteredTitle : t.gallery.emptyTitle}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-ink-soft">
        {isFiltered ? t.gallery.emptyFilteredBody : t.gallery.emptyBody}
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isFiltered ? (
          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-transform"
          >
            {t.gallery.seeAll}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => openChat(t.gallery.askRepairPrompt)}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.gallery.askRepair}
          </button>
        )}
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-paper"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t.gallery.askUs}
        </Link>
      </div>
    </div>
  );
}
