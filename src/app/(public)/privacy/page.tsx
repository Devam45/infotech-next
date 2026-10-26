import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Shield } from "lucide-react";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { Markdown } from "@/components/public/chat/Markdown";
import { formatIndianPhoneForDisplay } from "@/lib/phone-utils";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.privacy.title,
    description: t.meta.privacy.description,
    path: "/privacy",
  });
}

export default async function PrivacyPage() {
  const shop = await getShopSettings();
  const { t } = await getI18n();
  const vars = {
    site: new URL(SITE_URL).host,
    shop: shop.shop_name,
    locality: shop.address_locality,
    owner: shop.owner_name,
  };

  return (
    <div className="relative">
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <h1 className="enter font-display text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] font-extrabold text-ink">
          {t.privacy.titleLead} {t.privacy.titleAccent}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">{t.privacy.intro}</p>
        <p className="mt-4 text-[15px] text-ink-soft">
          {interpolate(t.privacy.lastUpdated, { date: t.privacy.updatedDate })}
        </p>
        {t.privacy.englishPrevails && (
          <p className="mt-2 text-[13px] text-ink-soft">{t.privacy.englishPrevails}</p>
        )}
      </section>

      <article className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="space-y-12 text-base leading-relaxed text-ink">
          {t.privacy.sections.map((section) => (
            <section key={section.title} className="rise">
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                {section.title}
              </h2>
              <div className="mt-4">
                <Markdown text={interpolate(section.body, vars)} />
              </div>
            </section>
          ))}

          <section>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {t.privacy.contactTitle}
            </h2>
            <p className="mt-4">{t.privacy.contactBody}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {shop.email && (
                <a
                  href={`mailto:${shop.email}`}
                  className="flex items-center gap-3 rounded-2xl border border-line/70 bg-paper p-4 shadow-soft transition-colors hover:border-brand/40"
                >
                  <Mail className="h-5 w-5 text-brand" aria-hidden="true" />
                  <span>
                    <span className="block text-[13px] text-ink-soft">{t.privacy.email}</span>
                    <span className="font-medium text-ink">{shop.email}</span>
                  </span>
                </a>
              )}
              <Link
                href="/contact"
                className="flex items-center gap-3 rounded-2xl border border-line/70 bg-paper p-4 shadow-soft transition-colors hover:border-brand/40"
              >
                <MessageCircle className="h-5 w-5 text-ok" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] text-ink-soft">{t.privacy.whatsappCall}</span>
                  <span className="font-medium text-ink">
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
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand hover:underline"
          >
            <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
            {t.privacy.backHome}
          </Link>
        </div>
      </article>
    </div>
  );
}
