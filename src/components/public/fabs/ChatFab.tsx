"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { ChatComingSoonDialog } from "./ChatComingSoonDialog";

export function ChatFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <motion.button initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.7, type: "spring", stiffness: 200 }} type="button" onClick={() => setOpen(true)} aria-label="Open AI chat assistant" className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 transition-transform hover:scale-110 hover:shadow-xl hover:shadow-brand/40 dark:bg-brand-light dark:text-slate-900">
        <Sparkles className="h-6 w-6" />
        <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900" style={{ backgroundImage: "linear-gradient(90deg, transparent 0%, rgba(251, 146, 60, 0.3) 50%, transparent 100%)", backgroundSize: "200% 100%", animation: "shimmer 3s linear infinite" }}>
          Ask AI · Coming soon
        </span>
        <span className="absolute -right-1 -top-1 inline-flex h-3 w-3 items-center justify-center rounded-full bg-amber-400 text-[8px] font-bold text-white">
          •
        </span>
      </motion.button>
      <ChatComingSoonDialog open={open} onOpenChange={setOpen} />
    </>
  );
}