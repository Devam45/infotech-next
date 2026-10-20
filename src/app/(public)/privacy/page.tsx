import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Shield } from "lucide-react";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Markdown } from "@/components/public/chat/Markdown";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";

export async function generateMetadata() {
  const { t } = getI18n();
  return pageMetadata({
    title: t.meta.privacy.title,
    description: t.meta.privacy.description,
    path: "/privacy",
  });
}

export default async function PrivacyPage() {
  const shop = await getShopSettings();
  const { t } = getI18n();
  const vars = {
    site: new URL(SITE_URL).host,
    shop: shop.shop_name,
    locality: shop.address_locality,
    owner: shop.owner_name,
  };

  return (
    <div className="relative">
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/5 px-4 py-1.5 text-xs font-medium text-brand-accent">
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          {t.privacy.eyebrow}
        </div>
        <h1 className="mt-6 font-display text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
          {t.privacy.titleLead}{" "}
          <span className="bg-gradient-to-r from-brand-accent via-brand to-brand-accent bg-clip-text text-transparent">
            {t.privacy.titleAccent}
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          {t.privacy.intro}
        </p>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          {interpolate(t.privacy.lastUpdated, { date: t.privacy.updatedDate })}
        </p>
        {t.privacy.englishPrevails && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {t.privacy.englishPrevails}
          </p>
        )}
      </section>

      <article className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="space-y-12 text-base leading-relaxed text-slate-700 dark:text-slate-300">
          {t.privacy.sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {section.title}
              </h2>
              <div className="mt-4">
                <Markdown text={interpolate(section.body, vars)} />
              </div>
            </section>
          ))}

          <section>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.privacy.contactTitle}
            </h2>
            <p className="mt-4">{t.privacy.contactBody}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {shop.email && (
                <a
                  href={`mailto:${shop.email}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white/70 p-4 transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
                >
                  <Mail className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-slate-500">{t.privacy.email}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{shop.email}</span>
                  </span>
                </a>
              )}
              <Link
                href="/contact"
                className="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white/70 p-4 transition-colors hover:border-brand-accent/40 dark:border-slate-700/60 dark:bg-slate-800/40"
              >
                <MessageCircle className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <span>
                  <span className="block text-xs text-slate-500">{t.privacy.whatsappCall}</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {formatIndianPhoneForDisplay(shop.phone_mobile)}
                  </span>
                </span>
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-16 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline"
          >
            <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
            {t.privacy.backHome}
          </Link>
        </div>
      </article>
    </div>
  );
}
