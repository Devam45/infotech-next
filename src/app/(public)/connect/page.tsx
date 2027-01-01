/** How to ask the shop from Claude or ChatGPT, through its MCP server (/api/mcp, ADR-017). */

import { ExternalLink } from "lucide-react";
import { container } from "@/infrastructure/container";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { formatCalendarDate, interpolate } from "@/i18n/format";
import { OpenNowBadge } from "@/components/public/OpenNowBadge";
import { PageHead } from "@/components/public/PageHead";
import { ConnectAddress, ConnectQuestions } from "./ConnectParts";

export const dynamic = "force-dynamic";

/** When someone last followed the steps in both apps' own guides. */
const STEPS_CHECKED = "2026-12-31";

export async function generateMetadata() {
  const [shop, { t }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = { shortName: shop.short_name, locality: shop.address_locality };
  return pageMetadata({
    title: t.meta.connect.title,
    description: interpolate(t.meta.connect.description, vars),
    path: "/connect",
  });
}

export default async function ConnectPage() {
  const [{ t, locale }, products, faqs] = await Promise.all([
    getI18n(),
    container.productRepository.find({ is_active: true }).catch(() => []),
    container.faqRepository.findAllPublished().catch(() => []),
  ]);
  const c = t.connect;
  const fact = "inline-flex h-9 items-center rounded-md bg-paper px-3 text-[15px] font-bold";

  return (
    <>
      <PageHead title={c.title} intro={c.intro}>
        <ConnectAddress address={`${SITE_URL}/api/mcp`} />
        <p className="mt-6">{c.sees}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <OpenNowBadge />
          {products.length > 0 && (
            <span className={fact}>{interpolate(c.products, { count: products.length })}</span>
          )}
          {faqs.length > 0 && (
            <span className={fact}>{interpolate(c.answers, { count: faqs.length })}</span>
          )}
        </div>
      </PageHead>

      <section className="px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 lg:grid-cols-2">
            {c.apps.map((app) => (
              <section key={app.name} className="surface flex flex-col p-6 sm:p-8">
                <h2 className="font-display text-2xl">{app.name}</h2>
                <ol className="mt-5 list-decimal space-y-3 pl-6 text-[17px] marker:font-bold marker:text-ink-soft">
                  {app.steps.map((step) => (
                    <li key={step} className="pl-1">
                      {step}
                    </li>
                  ))}
                </ol>
                <p className="mt-5 text-ink-soft">{app.note}</p>
                <div className="mt-auto pt-6">
                  <a
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-line"
                  >
                    <ExternalLink aria-hidden="true" />
                    {app.open}
                  </a>
                </div>
              </section>
            ))}
          </div>
          <p className="mt-4 text-[15px] text-ink-soft">
            {interpolate(c.checked, {
              date: formatCalendarDate(STEPS_CHECKED, locale, { dateStyle: "long" }),
            })}
          </p>

          <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-16">
            <section className="lg:col-span-7">
              <h2 className="t-section font-display">{c.tryTitle}</h2>
              <p className="mt-3 text-lg text-ink-soft">{c.here}</p>
              <ConnectQuestions />
            </section>
            <section className="self-start rounded-2xl bg-mist p-6 sm:p-8 lg:col-span-5">
              <h2 className="font-display text-2xl">{c.limitsTitle}</h2>
              <p className="mt-3 text-[17px]">{c.limits}</p>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}
