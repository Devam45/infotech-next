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
      <div className="relative mx-auto inline-flex h-24 w-24 items-center justify-center rounded-full bg-brand">
        <PackageSearch className="h-10 w-10 text-brand" aria-hidden="true" />
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink">
        {searchTerm
          ? interpolate(t.inventory.empty.titleQuery, { query: searchTerm })
          : t.inventory.empty.titleFilters}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-ink-soft">{t.inventory.empty.body}</p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
        {searchTerm && (
          <button
            type="button"
            onClick={() =>
              openChat(interpolate(t.inventory.empty.askAiPrompt, { query: searchTerm }))
            }
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink transition-transform"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.inventory.empty.askAi}
          </button>
        )}
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-transform"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.inventory.empty.clear}
        </Link>
        <a
          href={whatsappUrl(shop.phone_mobile, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-line hover:text-ok"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t.inventory.empty.whatsapp}
        </a>
      </div>
    </div>
  );
}
