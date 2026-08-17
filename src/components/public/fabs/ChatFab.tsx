"use client";

/**
 * ChatFab — the floating "Ask AI" trigger button.
 *
 * Preserves the visual language of the earlier placeholder button
 * (brand gradient, Sparkles icon, spring-in entrance) but now opens
 * the real chat dialog (INF-078). The tooltip text and the "new"
 * indicator dot were removed because the assistant is no longer a
 * coming-soon preview.
 *
 * Sits inside FloatingActions alongside WhatsAppFab — same slot,
 * same z-index, same offsets. No changes to FloatingActions or
 * WhatsAppFab.
 */

import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { ChatDialog } from "./ChatDialog";

export function ChatFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.7, type: "spring", stiffness: 200 }}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open AI chat assistant"
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 transition-transform hover:scale-110 hover:shadow-xl hover:shadow-brand/40 dark:bg-brand-light dark:text-slate-900"
      >
        <Sparkles className="h-6 w-6" />
        <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
          Ask AI · Chat with us
        </span>
      </motion.button>
      <ChatDialog open={open} onOpenChange={setOpen} />
    </>
  );
}