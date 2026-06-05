/**
 * FAQ content + types, extracted so both:
 * - The server page.tsx (which generates FAQPage JSON-LD)
 * - The client FaqContent.tsx (which renders the accordion + search)
 * can import from a single source.
 *
 * Owner self-service editing of FAQ items is deferred to a future
 * task. Edits here require a code change + Vercel deploy (~60s).
 */

import { Clock, Wrench, Package, Camera, CreditCard } from "lucide-react";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: string;
  icon: typeof Clock;
  label: string;
  items: FaqItem[];
}

export const FAQ: FaqCategory[] = [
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
