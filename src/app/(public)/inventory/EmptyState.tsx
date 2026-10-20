"use client";

import Link from "next/link";
import { MessageCircle, PackageSearch, RotateCcw, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { whatsappUrl } from "@/lib/shop";

export function EmptyState({ searchTerm }: { searchTerm?: string }) {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const waMessage = searchTerm
    ? interpolate(t.wa.inventoryNoResults, { query: searchTerm })
    : t.wa.inventoryNoResultsGeneric;

  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <div className="relative mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20 backdrop-blur-md">
        <PackageSearch className="h-10 w-10 text-brand-accent" aria-hidden="true" />
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {searchTerm
          ? interpolate(t.inventory.empty.titleQuery, { query: searchTerm })
          : t.inventory.empty.titleFilters}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
        {t.inventory.empty.body}
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
        {searchTerm && (
          <button
            type="button"
            onClick={() =>
              openChat(interpolate(t.inventory.empty.askAiPrompt, { query: searchTerm }))
            }
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-brand to-brand-light px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/30 transition-transform hover:scale-[1.02]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.inventory.empty.askAi}
          </button>
        )}
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] dark:bg-white dark:text-slate-900"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.inventory.empty.clear}
        </Link>
        <a
          href={whatsappUrl(shop.phone_mobile, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/70 px-5 py-2.5 text-sm font-semibold text-slate-700 backdrop-blur-sm transition-colors hover:border-emerald-500/40 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t.inventory.empty.whatsapp}
        </a>
      </div>
    </div>
  );
}
