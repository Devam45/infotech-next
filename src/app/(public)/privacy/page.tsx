import Link from "next/link";
import { Shield, Mail, MessageCircle, ArrowRight } from "lucide-react";
import { buildMetadata, SITE_NAME, BUSINESS_EMAIL, BUSINESS_PHONE_DISPLAY } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "How Infotech Systems and Solutions collects, uses, and protects your personal information. Your rights and how to contact us about your data.",
  path: "/privacy",
});

const LAST_UPDATED = "June 2026";

export default function PrivacyPage() {
  return (
    <div className="relative">
      {/* HERO */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent">
          <Shield className="h-3.5 w-3.5" />
          Privacy &amp; data
        </div>

        <h1 className="mt-6 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
          Privacy{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            policy.
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          We&apos;re a small family-run shop &mdash; not a data company. This page explains what
          information we collect when you interact with us, why, and how you can ask us to change or
          delete it.
        </p>

        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          Last updated: {LAST_UPDATED}
        </p>
      </section>

      {/* CONTENT */}
      <article className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="space-y-12 text-base leading-relaxed text-slate-700 dark:text-slate-300">
          {/* 1. INTRO */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              1. Who this applies to
            </h2>
            <p className="mt-4">
              This policy covers anyone who visits our website at{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                infotech-next.vercel.app
              </span>
              , contacts us via WhatsApp, phone, email, or in person, or otherwise shares
              information with {SITE_NAME} in Dombivli East, Maharashtra.
            </p>
            <p className="mt-3">
              We are a small computer shop &mdash; not a technology platform. The information we
              handle stays with us. We don&apos;t sell it, rent it, or share it with advertisers.
              Ever.
            </p>
          </section>

          {/* 2. WHAT WE COLLECT */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              2. What we collect
            </h2>
            <p className="mt-4">The information we collect depends on how you interact with us:</p>
            <ul className="mt-4 space-y-3 pl-5">
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  When you message us
                </span>{" "}
                (WhatsApp, email, contact form): your name, phone number or email, and the contents
                of your message. If you send photos of a device that needs service, we keep those.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  When you become a customer
                </span>{" "}
                (purchase, repair, installation): your name, contact details, the items or services
                involved, payment details (we don&apos;t store card numbers &mdash; the bank does),
                and a GST billing name if you ask for one.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  When you visit our website
                </span>
                : basic anonymized hosting logs (IP address, browser type, pages visited) that our
                hosting provider Vercel collects for security and reliability purposes.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  When you use the AI assistant
                </span>{" "}
                (coming in a future release): the contents of your chat will be saved so we can
                improve the assistant and follow up on your questions. We&apos;ll update this policy
                with full details before that feature launches.
              </li>
            </ul>
          </section>

          {/* 3. WHY WE COLLECT IT */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              3. Why we collect it
            </h2>
            <p className="mt-4">We collect only what we need to:</p>
            <ul className="mt-4 space-y-2 pl-5">
              <li className="list-disc">
                Reply to your inquiries and quote your repairs accurately
              </li>
              <li className="list-disc">
                Fulfill orders, schedule installations, and track warranty claims
              </li>
              <li className="list-disc">Issue invoices and comply with GST and other tax laws</li>
              <li className="list-disc">
                Improve our service based on feedback and common questions
              </li>
              <li className="list-disc">Keep the website secure and operational</li>
            </ul>
            <p className="mt-4">
              We don&apos;t use your information for any other purpose without telling you first.
            </p>
          </section>

          {/* 4. WHO WE SHARE IT WITH */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              4. Who we share it with
            </h2>
            <p className="mt-4">
              We don&apos;t sell your data. We don&apos;t share it with advertisers. We don&apos;t
              pass it to other businesses for marketing purposes.
            </p>
            <p className="mt-3">The only situations where your information leaves us:</p>
            <ul className="mt-4 space-y-2 pl-5">
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  Service providers we use to run the business
                </span>{" "}
                &mdash; our hosting provider (Vercel), database provider (Supabase), email provider
                (Resend). These are standard infrastructure providers; they don&apos;t see your data
                for any purpose other than keeping our services running.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  Payment processors
                </span>{" "}
                &mdash; if you pay by card or UPI, the bank or payment app handles your payment
                details directly. We only see that a transaction was completed.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  Legal requirements
                </span>{" "}
                &mdash; if law enforcement makes a valid legal request, we may have to share
                information. We will only share what is specifically requested and lawful.
              </li>
            </ul>
          </section>

          {/* 5. HOW LONG WE KEEP IT */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              5. How long we keep it
            </h2>
            <p className="mt-4">Different types of information have different lifespans:</p>
            <ul className="mt-4 space-y-2 pl-5">
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  General inquiries
                </span>{" "}
                (WhatsApp/email messages that didn&apos;t lead to a purchase): kept for 12 months,
                then deleted.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">Customer records</span>{" "}
                (purchases, repairs, installations): kept indefinitely so we can honor warranties,
                recall details for future service, and comply with tax record-keeping requirements.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">
                  Invoices and tax records
                </span>
                : kept for at least 8 years per Indian GST rules.
              </li>
              <li className="list-disc">
                <span className="font-medium text-slate-900 dark:text-white">Website logs</span>:
                typically purged by our hosting provider within 30&ndash;90 days.
              </li>
            </ul>
            <p className="mt-4">
              You can ask us to delete your data at any time &mdash; see section 7 below.
            </p>
          </section>

          {/* 6. COOKIES & ANALYTICS */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              6. Cookies and analytics
            </h2>
            <p className="mt-4">
              Our website currently uses minimal cookies: one to remember your light/dark theme
              preference, and standard cookies our hosting provider uses for basic operation and
              security.
            </p>
            <p className="mt-3">
              We do <em>not</em> currently use Google Analytics, Facebook Pixel, or any third-party
              tracking. If we add analytics in the future, we&apos;ll update this policy and use a
              privacy-respecting alternative.
            </p>
          </section>

          {/* 7. YOUR RIGHTS */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              7. Your rights
            </h2>
            <p className="mt-4">
              Under India&apos;s Digital Personal Data Protection Act, 2023, you have the right to:
            </p>
            <ul className="mt-4 space-y-2 pl-5">
              <li className="list-disc">Ask what data we have about you</li>
              <li className="list-disc">Ask us to correct anything that&apos;s wrong</li>
              <li className="list-disc">
                Ask us to delete your data (subject to tax-law retention requirements)
              </li>
              <li className="list-disc">
                Withdraw consent for us to use your data for any non-essential purpose
              </li>
            </ul>
            <p className="mt-4">
              We&apos;ll respond to any such request within 30 days. If we can&apos;t honor a
              request fully (for example, we&apos;re legally required to keep invoice records),
              we&apos;ll explain why and what we can do.
            </p>
          </section>

          {/* 8. CONTACT */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              8. Contact us about your data
            </h2>
            <p className="mt-4">
              The simplest way to ask anything about your data is to message us directly. We&apos;ll
              respond personally &mdash; not via a form letter.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <a
                href={`mailto:${BUSINESS_EMAIL}`}
                className="group flex items-start gap-3 rounded-2xl border border-slate-200/60 bg-white/70 p-5 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-brand-accent/40 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent/10">
                  <Mail className="h-5 w-5 text-brand-accent" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">Email</p>
                  <p className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-400">
                    {BUSINESS_EMAIL}
                  </p>
                </div>
              </a>
              <Link
                href="/contact"
                className="group flex items-start gap-3 rounded-2xl border border-slate-200/60 bg-white/70 p-5 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-brand-accent/40 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent/10">
                  <MessageCircle className="h-5 w-5 text-brand-accent" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">WhatsApp / call</p>
                  <p className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-400">
                    {BUSINESS_PHONE_DISPLAY}
                  </p>
                </div>
              </Link>
            </div>
          </section>

          {/* 9. CHANGES TO THIS POLICY */}
          <section>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              9. Changes to this policy
            </h2>
            <p className="mt-4">
              When we make material changes to this policy &mdash; for example, when we launch the
              AI assistant or add new features &mdash; we&apos;ll update the &ldquo;Last
              updated&rdquo; date at the top of this page. For substantial changes, we&apos;ll also
              mention it on the home page for a reasonable period.
            </p>
          </section>
        </div>

        {/* Back to home CTA */}
        <div className="mt-16 border-t border-slate-200/60 pt-8 dark:border-slate-700/60">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:underline"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
            Back to home
          </Link>
        </div>
      </article>
    </div>
  );
}
