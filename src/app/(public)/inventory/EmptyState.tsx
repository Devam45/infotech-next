"use client";

import Link from "next/link";
import { MessageCircle, RotateCcw, Sparkles } from "lucide-react";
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
    <div className="mt-10 max-w-2xl">
      <h2 className="painted font-display text-[clamp(2rem,1.4rem+2.4vw,3.25rem)]">
        {searchTerm
          ? interpolate(t.inventory.empty.titleQuery, { query: searchTerm })
          : t.inventory.empty.titleFilters}
      </h2>
      <p className="mt-4 text-lg">{t.inventory.empty.body}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <a
          href={whatsappUrl(shop.phone_mobile, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-wa"
        >
          <MessageCircle aria-hidden="true" />
          {t.inventory.empty.whatsapp}
        </a>
        {searchTerm && (
          <button
            type="button"
            onClick={() =>
              openChat(interpolate(t.inventory.empty.askAiPrompt, { query: searchTerm }))
            }
            className="btn btn-main"
          >
            <Sparkles aria-hidden="true" />
            {t.inventory.empty.askAi}
          </button>
        )}
        <Link href="/inventory" className="btn btn-line">
          <RotateCcw aria-hidden="true" />
          {t.inventory.empty.clear}
        </Link>
      </div>
    </div>
  );
}
