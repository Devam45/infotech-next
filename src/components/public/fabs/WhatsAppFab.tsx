"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { whatsappUrl } from "@/lib/shop";

export function WhatsAppFab() {
  const { t } = useI18n();
  const shop = useShop();
  const [bouncing, setBouncing] = useState(false);
  const hasBounced = useRef(false);

  useEffect(() => {
    // One attention bounce after 8s of dwell time.
    const timer = setTimeout(() => {
      if (hasBounced.current) return;
      hasBounced.current = true;
      setBouncing(true);
      setTimeout(() => setBouncing(false), 800);
    }, 8_000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.a
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.4, type: "spring", stiffness: 220 }}
      href={whatsappUrl(shop.phone_mobile, t.wa.general)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.fab.whatsapp}
      className={`group relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition-transform hover:scale-110 hover:shadow-xl hover:shadow-emerald-600/40 ${bouncing ? "animate-bounce-attention" : ""}`}
    >
      <MessageCircle className="h-6 w-6" />
      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 dark:bg-white dark:text-slate-900">
        {t.fab.whatsappTooltip}
      </span>
    </motion.a>
  );
}
