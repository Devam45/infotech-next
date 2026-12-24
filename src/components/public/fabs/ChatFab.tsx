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
      className="btn min-h-12 bg-warm text-[#3a0a1c] shadow-lift"
    >
      <Sparkles aria-hidden="true" />
      {t.common.askAi}
    </button>
  );
}
