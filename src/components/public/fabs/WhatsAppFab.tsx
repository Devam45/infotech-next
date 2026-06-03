"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";

export function WhatsAppFab() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I have a question.")}`;

  const [bouncing, setBouncing] = useState(false);
  const hasBounced = useRef(false);

  useEffect(() => {
    // After 8s of page dwell, single bounce-attention — once only
    const t = setTimeout(() => {
      if (!hasBounced.current) {
        setBouncing(true);
        hasBounced.current = true;
        setTimeout(() => setBouncing(false), 800);
      }
    }, 8_000);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.a
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`group relative flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-lg shadow-green-600/30 transition-transform hover:scale-110 hover:shadow-xl hover:shadow-green-600/40 ${bouncing ? "animate-bounce-attention" : ""}`}
    >
      <MessageCircle className="h-6 w-6" />
      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
        Chat on WhatsApp · Reply in ~5 min
      </span>
    </motion.a>
  );
}