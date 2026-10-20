"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MapPin, MessageCircle, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import { useShop } from "@/components/providers/ShopProvider";
import { useChatController } from "@/components/public/chat/ChatProvider";
import { whatsappUrl } from "@/lib/shop";

export function HomeCTA() {
  const { t } = useI18n();
  const shop = useShop();
  const { openChat } = useChatController();
  const waMessage = interpolate(t.wa.home, {
    shortName: shop.short_name,
    locality: shop.address_locality,
  });

  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[2rem] border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 shadow-2xl dark:border-slate-700/60 sm:p-12 lg:p-16"
        >
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />

          <div className="relative text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
              {t.cta.badge}
            </div>
            <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t.cta.titleLead}{" "}
              <span className="bg-gradient-to-r from-brand-accent via-orange-300 to-brand-accent bg-clip-text text-transparent">
                {t.cta.titleAccent}
              </span>
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.cta.body}
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <a
                href={whatsappUrl(shop.phone_mobile, waMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.03] hover:shadow-xl"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t.cta.whatsapp}
              </a>
              <button
                type="button"
                onClick={() => openChat()}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 shadow-lg transition-all hover:scale-[1.03]"
              >
                <Sparkles className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                {t.common.askAi}
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                <MapPin className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                {t.cta.visit}
              </Link>
            </div>
            <p className="mt-6 text-xs text-slate-400">{t.cta.note}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
