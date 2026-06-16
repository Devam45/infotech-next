import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail } from "lucide-react";
import { BUSINESS_EMAIL, BUSINESS_PHONE_LANDLINE, SITE_TAGLINE } from "@/lib/seo";

const ADDRESS_LINES = [
  "Shop No. 1/A, Parshuram Bhuvan,",
  "Patkarwada, Bhagat Singh Road,",
  "Near Bank of India,",
  "Dombivli East, Maharashtra 421201",
];

const ADDRESS_QUERY = encodeURIComponent(
  "Infotech Systems and Solutions, Dombivli East, Maharashtra 421201",
);
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${ADDRESS_QUERY}`;

const HOURS = [
  { day: "Monday", hours: "10 AM – 1 PM" },
  { day: "Tuesday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Wednesday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Thursday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Friday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Saturday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
  { day: "Sunday", hours: "10 AM – 2 PM, 5 PM – 9 PM" },
];

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function PublicFooter() {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const phoneDisplay = phone || "+91 XXXXX XXXXX";

  return (
    <footer className="relative z-30 mt-24 border-t border-slate-200/60 bg-white/60 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-900/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Col 1: Brand */}
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/logo-iss.png"
                alt="Infotech Systems and Solutions logo"
                width={120}
                height={68}
                className="h-10 w-auto"
              />
              <div className="flex flex-col leading-tight">
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  Infotech Systems
                </span>
                <span className="text-[10px] font-medium uppercase tracking-widest text-brand-accent">
                  {SITE_TAGLINE}
                </span>
              </div>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Family-run computer shop in Dombivli. Authorized dealer for Dell, Acer, Asus, HP,
              Lenovo and Intel — with honest repairs and on-site service.
            </p>
            <div className="mt-4 flex gap-3">
              <a
                href="#"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-brand-accent hover:text-brand-accent dark:border-slate-700 dark:text-slate-400"
                aria-label="Instagram"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-brand-accent hover:text-brand-accent dark:border-slate-700 dark:text-slate-400"
                aria-label="Facebook"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Col 2: Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Visit us
            </h3>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-3 block rounded-md text-sm text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
            >
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                <span>
                  {ADDRESS_LINES.map((line, i) => (
                    <span key={i} className="block">
                      {line}
                    </span>
                  ))}
                  <span className="mt-1 inline-block text-xs font-medium underline-offset-2 group-hover:underline">
                    Open in Google Maps →
                  </span>
                </span>
              </div>
            </a>
            <div className="mt-4 space-y-2 text-sm">
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-2 text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
              >
                <Phone className="h-4 w-4 text-brand-accent" />
                {phoneDisplay}
              </a>
              <a
                href={`tel:${BUSINESS_PHONE_LANDLINE.replace(/\D/g, "")}`}
                className="flex items-center gap-2 text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
              >
                <Phone className="h-4 w-4 text-brand-accent" />
                {BUSINESS_PHONE_LANDLINE}
                <span className="text-xs text-slate-500 dark:text-slate-500">(landline)</span>
              </a>
              <a
                href={`mailto:${BUSINESS_EMAIL}`}
                className="flex items-center gap-2 text-slate-600 transition-colors hover:text-brand-accent dark:text-slate-400"
              >
                <Mail className="h-4 w-4 text-brand-accent" />
                {BUSINESS_EMAIL}
              </a>
            </div>
          </div>

          {/* Col 3: Hours */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Hours
            </h3>
            <table className="mt-3 text-sm">
              <tbody>
                {HOURS.map((h) => (
                  <tr key={h.day} className="text-slate-600 dark:text-slate-400">
                    <td className="py-1 pr-4 font-medium text-slate-700 dark:text-slate-300">
                      {h.day}
                    </td>
                    <td className="py-1 tabular-nums">{h.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
              Closed during the daily 2–5 PM lunch break.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200/50 pt-6 text-xs text-slate-500 dark:border-slate-800/50 dark:text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Infotech Systems and Solutions. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="text-slate-500 transition-colors hover:text-brand-accent dark:text-slate-500"
            >
              Privacy
            </Link>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <p>
              Built with care in <span className="font-medium text-brand-accent">Dombivli</span> 🛠️
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}