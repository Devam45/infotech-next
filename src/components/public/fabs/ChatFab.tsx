"use client";

/**
 * ChatFab — the floating "Ask AI" trigger. Opens the assistant through
 * the shared ChatProvider, so every entry point uses the same session.
 */

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useChatController } from "@/components/public/chat/ChatProvider";

export function ChatFab() {
  const { t } = useI18n();
  const { openChat, isOpen } = useChatController();

  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.6, type: "spring", stiffness: 220 }}
      type="button"
      onClick={() => openChat(undefined, { surface: "fab" })}
      aria-label={t.fab.chat}
      aria-expanded={isOpen}
      className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand via-brand-light to-brand-accent text-white shadow-lg shadow-brand/30 transition-transform hover:scale-110 hover:shadow-xl hover:shadow-brand/40"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-gradient-to-br from-brand to-brand-accent opacity-60 blur-md transition-opacity group-hover:opacity-90"
      />
      <Sparkles className="relative h-6 w-6" />
      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 dark:bg-white dark:text-slate-900">
        {t.fab.chatTooltip}
      </span>
    </motion.button>
  );
}
