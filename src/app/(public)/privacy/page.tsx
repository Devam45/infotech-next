import Link from "next/link";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { PageHead } from "@/components/public/PageHead";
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
    <>
      <PageHead
        field="maroon"
        title={`${t.privacy.titleLead} ${t.privacy.titleAccent}`}
        intro={t.privacy.intro}
      >
        <p className="mt-4">
          {interpolate(t.privacy.lastUpdated, { date: t.privacy.updatedDate })}
        </p>
        {t.privacy.englishPrevails && <p className="mt-1">{t.privacy.englishPrevails}</p>}
      </PageHead>

      <article className="mx-auto max-w-3xl space-y-12 px-4 py-14 text-[1.0625rem] sm:px-6 lg:px-8">
        {t.privacy.sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-3xl">{section.title}</h2>
            <div className="mt-4">
              <Markdown text={interpolate(section.body, vars)} />
            </div>
          </section>
        ))}

        <section>
          <h2 className="font-display text-3xl">{t.privacy.contactTitle}</h2>
          <p className="mt-4">{t.privacy.contactBody}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {shop.email && (
              <a href={`mailto:${shop.email}`} className="btn btn-line max-w-full break-all">
                <Mail aria-hidden="true" />
                <span className="sr-only">{t.privacy.email}: </span>
                {shop.email}
              </a>
            )}
            <Link href="/contact" className="btn btn-line">
              <MessageCircle aria-hidden="true" />
              <span className="sr-only">{t.privacy.whatsappCall}: </span>
              {formatIndianPhoneForDisplay(shop.phone_mobile)}
            </Link>
          </div>
          <Link href="/" className="link mt-8">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            {t.privacy.backHome}
          </Link>
        </section>
      </article>
    </>
  );
}
