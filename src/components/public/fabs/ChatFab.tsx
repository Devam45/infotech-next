"use client";

/** Floating "Ask AI" button (tablet/desktop). Labelled, flat, one fill. */

import { Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";

export function ChatFab() {
  const { t } = useI18n();
  const { openChat, isOpen } = useChatController();

  return (
    <button
      type="button"
      onClick={() => openChat(undefined, { surface: "fab" })}
      aria-label={t.fab.chat}
      aria-expanded={isOpen}
      className="inline-flex h-12 items-center gap-2 bg-brand px-5 text-[15px] font-semibold text-brand-ink shadow-lg shadow-ink/15 transition-[background-color,transform] duration-150 hover:bg-brand/90 active:translate-y-px"
    >
      <Sparkles className="h-5 w-5" aria-hidden="true" />
      {t.common.askAi}
    </button>
  );
}
