"use client";

import { motion } from "framer-motion";
import { Wrench, MapPin, Phone, Heart } from "lucide-react";

export function HomeOwner() {
  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: Image placeholder (swap with real photo later) */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand-accent to-brand-light shadow-2xl">
              {/* Decorative pattern overlay */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 20% 80%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 50%)",
                }}
              />

              {/* Center icon as placeholder for the real photo */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-white">
                  <div className="rounded-full bg-white/20 p-6 backdrop-blur-md">
                    <Wrench className="h-16 w-16" />
                  </div>
                  <p className="text-sm font-medium uppercase tracking-widest opacity-90">
                    Photo coming soon
                  </p>
                </div>
              </div>

              {/* Floating stats */}
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap gap-3">
                <div className="rounded-xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm dark:bg-slate-900/95">
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">15+</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Years in Dombivli</p>
                </div>
                <div className="rounded-xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm dark:bg-slate-900/95">
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">1000+</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Happy customers</p>
                </div>
              </div>
            </div>

            {/* Decorative accent shape */}
            <div
              aria-hidden="true"
              className="absolute -right-6 -top-6 -z-10 h-32 w-32 rounded-full bg-brand-accent/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-8 -left-8 -z-10 h-40 w-40 rounded-full bg-brand/20 blur-2xl"
            />
          </motion.div>

          {/* Right: Copy */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <Heart className="h-3.5 w-3.5" />
              Built in Dombivli, since 2010
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
              A shop that picks up the phone.
            </h2>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                Infotech Systems and Solutions has served families and small businesses across
                Dombivli for over fifteen years. We grew up alongside our customers — recommending
                the right laptop for a school project, sourcing the right desktop for a small
                business running on tight margins, fixing the printer that always breaks the night
                before a deadline.
              </p>
              <p>
                Computers are personal. Whatever you buy from us, we&apos;ll set it up the right way
                and pick up the phone when it acts up. That&apos;s the difference between a shop and
                a service.
              </p>
            </div>
            <p className="mt-6 text-sm font-medium text-slate-900 dark:text-white">— Rahul Dixit</p>

            {/* Inline contact strip */}
            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-slate-200/60 pt-6 text-sm dark:border-slate-700/60">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Infotech+Systems+and+Solutions+Dombivli+East"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-slate-700 transition-colors hover:text-brand-accent dark:text-slate-300"
              >
                <MapPin className="h-4 w-4 text-brand-accent" />
                Dombivli East
              </a>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <a
                href={`tel:${process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? ""}`}
                className="inline-flex items-center gap-2 text-slate-700 transition-colors hover:text-brand-accent dark:text-slate-300"
              >
                <Phone className="h-4 w-4 text-brand-accent" />
                Tap to call
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
