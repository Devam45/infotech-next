"use client";

/**
 * FAQ content is hardcoded in the FAQ constant below. This is intentional —
 * the content is stable (hours, policies, payment methods rarely change) and
 * building a full admin CRUD just for FAQ would have been over-engineering
 * for Phase 4.
 *
 * Owner self-service editing is deferred to a future task (likely Phase 6+).
 * That task will add: faqs table migration, IFaqRepository port + adapter,
 * /admin/faq routes for category/question CRUD, and swap this constant for
 * a server fetch.
 *
 * For now, edits require modifying this file directly (~30 seconds via
 * VS Code + commit + push + Vercel auto-deploy).
 */

import { useState, useMemo, useDeferredValue } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Search,
  X,
  ChevronDown,
  Clock,
  Wrench,
  Package,
  Camera,
  CreditCard,
  MessageCircle,
  HelpCircle,
} from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqCategory {
  id: string;
  icon: typeof Clock;
  label: string;
  items: FaqItem[];
}

const FAQ: FaqCategory[] = [
  {
    id: "hours",
    icon: Clock,
    label: "Hours & Visiting",
    items: [
      {
        question: "What are your shop hours?",
        answer:
          "Monday is a half-day (10 AM – 1 PM). Tuesday through Sunday we're open 10 AM – 2 PM and 5 PM – 9 PM, with a closed lunch break from 2 PM to 5 PM. The status badge on every page shows our current state in real time, so you'll always know whether we're open before you walk over.",
      },
      {
        question: "Do I need an appointment to drop something off?",
        answer:
          "Not at all. Walk-ins are welcome during open hours for repairs, quotes, or just browsing. If you're driving from outside Dombivli, it's never a bad idea to WhatsApp us first to confirm we're in the shop and not stepped out briefly.",
      },
      {
        question: "Where exactly are you located?",
        answer:
          "Shop No. 1/A, Parshuram Bhawan, Patkarwada, Shahid Bhagat Singh Road, Near P.P. Chambers, Dombivli East, Maharashtra 421201. A few minutes' walk from Dombivli East railway station. The Contact page has an embedded map and a direct link to Google Maps for directions.",
      },
      {
        question: "Is there parking nearby?",
        answer:
          "Two-wheeler parking is available right outside the shop. For cars, there's roadside parking on Shahid Bhagat Singh Road within a short walk — busier in the evenings. Auto-rickshaws drop right at the entrance.",
      },
    ],
  },
  {
    id: "repairs",
    icon: Wrench,
    label: "Repairs & Service",
    items: [
      {
        question: "How long do typical repairs take?",
        answer:
          "Most laptop and printer repairs are completed the same day or next day, depending on parts availability. Screen replacements typically need 1–2 days if the panel is in stock, longer if we need to order one. CCTV installations are usually a single-day job after we confirm scope. We'll always give you a clear timeline upfront and call if anything changes.",
      },
      {
        question: "Do you charge anything just to look at my device?",
        answer:
          "We charge a flat ₹250 service charge if a diagnosis is performed — covers our time inspecting the device and identifying the issue. The amount is adjusted into the final bill if you proceed with the repair, so you only pay it once. If we determine it's unrepairable or you choose not to proceed, the ₹250 stands. No surprise charges beyond that.",
      },
      {
        question: "Do you offer any warranty on repairs?",
        answer:
          "Yes — most repair work carries a 30-day workmanship warranty. If the same issue recurs within 30 days, bring it back and we'll fix it free. Parts we install separately follow the manufacturer's warranty (typically 90 days to 1 year depending on the component). We'll always tell you what's covered before starting work.",
      },
      {
        question: "Can you recover data from a dead hard drive?",
        answer:
          "We attempt data recovery on most failed drives in-house — typically successful for logical failures (corrupted partitions, accidental deletion, file system issues). For mechanical or severe failures, we work with specialized recovery partners. No guarantees, and recovery costs depend on the case. We'll always quote before starting and never bill if nothing is recovered.",
      },
      {
        question: "Do you do home or on-site service?",
        answer:
          "Yes, especially for desktop setups, CCTV installations, and networking jobs that don't move easily. On-site visit charges depend on distance and scope. For most laptops and printers, it's faster and cheaper to bring them to the shop. WhatsApp us with what you need and we'll suggest the best option.",
      },
    ],
  },
  {
    id: "products",
    icon: Package,
    label: "Products & Pricing",
    items: [
      {
        question: "Are your prices final or negotiable?",
        answer:
          "Our listed prices are honest market rates — we don't inflate them expecting customers to bargain down. For larger orders, bulk purchases, or longer-term business relationships, we're happy to discuss. What you won't get from us is the dance of fake high prices and theatrical discounts. The price we quote first is the price we mean.",
      },
      {
        question: "What's the difference between new and refurbished products?",
        answer:
          "Refurbished items are typically off-lease corporate machines (laptops, desktops) that have been fully tested, cleaned, reset, and verified working. They often have minor cosmetic wear but full functional health, and they come at a significantly lower price than new. We clearly label refurbished items in the inventory with a 'Refurbished' badge. Every refurbished unit comes with our standard 30-day workmanship guarantee.",
      },
      {
        question: "Do you accept returns or exchanges?",
        answer:
          "For new sealed products, we accept returns within 7 days of purchase if the box is unopened and the receipt is available. For opened or used items, exchanges are case-by-case — defects and DOA (dead on arrival) units are handled under manufacturer warranty. Repaired devices and special-order items are non-returnable. When in doubt, ask before buying.",
      },
      {
        question: "Can you order something that's not in your current inventory?",
        answer:
          "Almost always, yes. If you have a specific model in mind that we don't stock, WhatsApp us the model number or product link and we'll quote you. Most items can be sourced within 2–5 working days. A 30–50% advance is typical for special orders.",
      },
    ],
  },
  {
    id: "cctv",
    icon: Camera,
    label: "CCTV & Installation",
    items: [
      {
        question: "Do you do free site surveys for CCTV?",
        answer:
          "For locations in Dombivli and nearby (Kalyan, Thane), yes — a free site visit to understand your space and recommend a setup. For longer distances, we charge a nominal visit fee that gets adjusted into the final quote if you proceed. Survey usually takes 30–60 minutes depending on the property size.",
      },
      {
        question: "What does a typical CCTV setup cost?",
        answer:
          "A basic 4-camera HD system with a DVR, hard drive for ~1 week of recording, and cabling typically falls in the ₹15,000–₹25,000 range installed, depending on camera quality and cable length. Add cameras, IP-based systems, or longer recording windows push it higher. We'll give you a clear itemized quote with no surprise charges.",
      },
      {
        question: "Do you offer AMC (annual maintenance contracts)?",
        answer:
          "Yes, for CCTV and office IT setups. AMC typically covers 2–4 scheduled visits per year, priority response for any issues, and basic preventive maintenance. Pricing depends on the scope of your setup. WhatsApp us with what you have installed and we'll structure something appropriate.",
      },
    ],
  },
  {
    id: "payments",
    icon: CreditCard,
    label: "Payments & Receipts",
    items: [
      {
        question: "What payment methods do you accept?",
        answer:
          "UPI (all major apps — GPay, PhonePe, Paytm, BHIM), debit and credit cards (Visa, Mastercard, RuPay), and cash. For larger purchases or business orders, bank transfer (NEFT/RTGS) also works. No hidden charges or surcharges for any payment method.",
      },
      {
        question: "Do you provide GST bills?",
        answer:
          "Yes, GST-compliant invoices are issued for all purchases. If you need a bill in a specific business name with GSTIN for accounting purposes, mention it at the time of billing — we'll capture the details correctly. Itemized invoices with HSN codes are standard.",
      },
      {
        question: "Do you offer EMI options?",
        answer:
          "For card-based purchases above ₹10,000, EMI is available through participating banks (typically 3, 6, 9, 12-month plans) directly through your card. We don't have separate in-house EMI, but the bank EMI process is straightforward at the time of card swipe. UPI-based EMI through select apps may also be available — ask at billing.",
      },
    ],
  },
];

export default function FaqPage() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi! I have a question that's not in your FAQ.")}`;

  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);

  const filteredCategories = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    if (!query) return FAQ;
    return FAQ.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.question.toLowerCase().includes(query) || item.answer.toLowerCase().includes(query),
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [deferredSearch]);

  const totalResults = filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0);
  const totalQuestions = FAQ.reduce((sum, cat) => sum + cat.items.length, 0);
  const isSearching = deferredSearch.trim().length > 0;

  return (
    <div className="relative">
      {/* HERO */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Frequently asked
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-6 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
        >
          Questions,{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            answered.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
        >
          Everything customers most often ask us &mdash; about hours, repairs, pricing, CCTV, and
          payments. If yours isn&apos;t here, ping us on WhatsApp and we&apos;ll add it.
        </motion.p>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="relative mt-8"
        >
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search questions..."
            className="h-14 w-full rounded-2xl border border-slate-200/60 bg-white/80 pl-12 pr-12 text-base shadow-sm backdrop-blur-md placeholder:text-slate-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-white"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </motion.div>

        {isSearching && (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {totalResults === 0
              ? `No questions match "${deferredSearch}"`
              : `${totalResults} of ${totalQuestions} ${totalResults === 1 ? "question" : "questions"} match "${deferredSearch}"`}
          </p>
        )}
      </section>

      {/* JUMP NAV (only when not searching) */}
      {!isSearching && (
        <section className="mx-auto max-w-4xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2">
            {FAQ.map((cat) => {
              const Icon = cat.icon;
              return (
                <a
                  key={cat.id}
                  href={`#${cat.id}`}
                  className="group inline-flex items-center gap-2 rounded-full border border-slate-200/60 bg-white/70 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md transition-all hover:border-brand-accent/40 hover:text-brand-accent dark:border-slate-700/60 dark:bg-slate-800/40 dark:text-slate-200"
                >
                  <Icon className="h-4 w-4 text-brand-accent" />
                  {cat.label}
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
        {filteredCategories.length === 0 ? (
          <div className="mx-auto mt-12 max-w-md text-center">
            <div className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-accent/20 to-brand/20">
              <Search className="h-8 w-8 text-brand-accent" />
            </div>
            <h2 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
              Nothing matched your search
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Try a different keyword, or ping us on WhatsApp and we&apos;ll answer directly.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:scale-[1.02]"
            >
              <MessageCircle className="h-4 w-4" />
              Ask on WhatsApp
            </a>
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const CatIcon = cat.icon;
            return (
              <motion.section
                key={cat.id}
                id={cat.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5 }}
                className="scroll-mt-24 py-10 first:pt-4"
              >
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-accent/10">
                    <CatIcon className="h-5 w-5 text-brand-accent" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {cat.label}
                  </h2>
                </div>

                <div className="mt-6 space-y-3">
                  {cat.items.map((item) => (
                    <details
                      key={item.question}
                      className="group rounded-2xl border border-slate-200/60 bg-white/70 backdrop-blur-md transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
                      open={isSearching}
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-medium text-slate-900 dark:text-white">
                        {item.question}
                        <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.answer}
                      </div>
                    </details>
                  ))}
                </div>
              </motion.section>
            );
          })
        )}
      </div>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 text-center shadow-2xl dark:border-slate-700/60 sm:p-12"
        >
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand-accent/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />

          <div className="relative">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent">
              <HelpCircle className="h-3.5 w-3.5" />
              Still curious?
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Didn&apos;t find your answer?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              Every customer&apos;s situation is a little different. WhatsApp us with your specific
              question &mdash; we&apos;ll answer directly and add common ones to this page.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-green-600/30 transition-all hover:scale-[1.03]"
              >
                <MessageCircle className="h-5 w-5" />
                WhatsApp us
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:bg-white/15"
              >
                See all contact methods
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
