"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { MessageCircle, MapPin, Sparkles } from "lucide-react";

export function HomeCTA() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I have a question about your shop.")}`;

  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 shadow-2xl dark:border-slate-700/60 sm:p-12 lg:p-16"
        >
          {/* Decorative blobs inside the card */}
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />

          <div className="relative text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
              Talk to a human, not a chatbot
            </motion.div>

            <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Not sure what you need?{" "}
              <span className="bg-gradient-to-r from-brand-accent via-orange-300 to-brand-accent bg-clip-text text-transparent">
                We&apos;ll help.
              </span>
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Drop us a message on WhatsApp or come visit the shop. We&apos;ll walk you through
              options based on what you actually need — not what makes us the most commission.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-green-600/40"
              >
                <MessageCircle className="h-5 w-5" />
                WhatsApp us now
              </a>
              <Link
                href="/contact"
                className="group inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                <MapPin className="h-5 w-5 text-brand-accent" />
                Visit the shop
              </Link>
            </div>

            <p className="mt-6 text-xs text-slate-400">
              Typical WhatsApp reply: within 5 minutes during shop hours.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
