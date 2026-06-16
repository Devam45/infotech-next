"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { BUSINESS_BRAND_PARTNERS } from "@/lib/seo";

/**
 * Brand partner display configuration.
 *
 * Each partner has display styling that approximates the brand's visual
 * identity (colour palette, weight). When real SVG logos are sourced
 * (see public/partners/ — not yet populated), the PartnerCard rendering
 * can be swapped to use <Image src={`/partners/${slug}.svg`} ... />.
 *
 * Order matches the business card layout (top row Dell/Acer/Asus,
 * bottom row Intel/Lenovo/HP).
 */
const PARTNER_STYLES: Record<
  (typeof BUSINESS_BRAND_PARTNERS)[number],
  { textClass: string; bgClass: string; ringClass: string }
> = {
  Dell: {
    textClass: "text-[#007DB8]",
    bgClass: "bg-[#007DB8]/5",
    ringClass: "ring-[#007DB8]/20",
  },
  Acer: {
    textClass: "text-[#83B81A]",
    bgClass: "bg-[#83B81A]/5",
    ringClass: "ring-[#83B81A]/20",
  },
  Asus: {
    textClass: "text-[#00539B]",
    bgClass: "bg-[#00539B]/5",
    ringClass: "ring-[#00539B]/20",
  },
  Intel: {
    textClass: "text-[#0071C5]",
    bgClass: "bg-[#0071C5]/5",
    ringClass: "ring-[#0071C5]/20",
  },
  Lenovo: {
    textClass: "text-[#E2231A]",
    bgClass: "bg-[#E2231A]/5",
    ringClass: "ring-[#E2231A]/20",
  },
  HP: {
    textClass: "text-[#0096D6]",
    bgClass: "bg-[#0096D6]/5",
    ringClass: "ring-[#0096D6]/20",
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

export function HomePartners() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-2xl text-center"
      >
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          Authorized dealer
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Trusted by the brands you trust.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          We work directly with these manufacturers — so the laptops, desktops, and components you
          buy from us come with full manufacturer warranty and support.
        </p>
      </motion.div>

      {/* Partner grid */}
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={containerVariants}
        className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
      >
        {BUSINESS_BRAND_PARTNERS.map((brand) => {
          const s = PARTNER_STYLES[brand];
          return (
            <motion.div
              key={brand}
              variants={cardVariants}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className={`group relative flex aspect-[3/2] items-center justify-center overflow-hidden rounded-2xl border border-slate-200/60 bg-white/80 shadow-sm ring-1 backdrop-blur-md transition-all duration-300 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/60 ${s.ringClass}`}
            >
              {/* Subtle brand-tinted hover wash */}
              <div
                className={`absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${s.bgClass}`}
              />

              {/*
                Brand name as styled type — this is the placeholder rendering.
                When real SVGs are available in /public/partners/, replace the
                <span> below with <Image src={`/partners/${brand.toLowerCase()}.svg`} ... />.
              */}
              <span
                className={`relative text-xl font-bold tracking-tight transition-transform duration-300 group-hover:scale-105 sm:text-2xl ${s.textClass}`}
              >
                {brand}
              </span>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Trust line below grid */}
      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="mt-10 text-center text-sm text-slate-500 dark:text-slate-400"
      >
        Looking for a specific brand or model? Drop by the shop or message us — we&apos;ll help you
        find the right one.
      </motion.p>
    </section>
  );
}
