/** The parts every repair page shares: headline with contact buttons, the steps, the close. */

import { MessageCircle, Phone } from "lucide-react";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { seoVars } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { telUrl, whatsappUrl } from "@/lib/shop";

const PILL =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[17px] font-medium transition-colors";

export const SECTION_TITLE = "font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl";

/** The visitor's texts, and a function that fills in the shop's own facts. */
export async function repairTexts() {
  const [shop, { t }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = { ...seoVars(shop), owner: shop.owner_name.split(" ")[0] ?? shop.owner_name };
  return { t, shop, fill: (text: string) => interpolate(text, vars) };
}

export async function RepairHero({
  title,
  intro,
  whatsapp,
}: {
  title: string;
  intro: string;
  whatsapp: string;
}) {
  const { t, shop, fill } = await repairTexts();
  return (
    <div className="enter max-w-3xl">
      <h1 className="text-balance font-display text-[clamp(2.4rem,1.5rem+3.4vw,4.5rem)] font-extrabold text-ink">
        {fill(title)}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">{fill(intro)}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappUrl(shop.phone_mobile, whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${PILL} bg-wa text-white hover:bg-wa/90`}
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          {t.common.whatsappUs}
        </a>
        <a href={telUrl(shop.phone_mobile)} className={`${PILL} bg-ink text-paper hover:bg-ink/85`}>
          <Phone className="h-5 w-5" aria-hidden="true" />
          {t.fab.call}
        </a>
      </div>
    </div>
  );
}

export async function RepairSteps() {
  const { t, fill } = await repairTexts();
  return (
    <section className="rise mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h2 className={SECTION_TITLE}>{t.repairs.stepsTitle}</h2>
      <ol className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
        {t.repairs.steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-paper"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="text-xl font-semibold text-ink">{fill(step.title)}</h3>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{fill(step.body)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export async function RepairClose({ whatsapp }: { whatsapp: string }) {
  const { t, shop } = await repairTexts();
  return (
    <ClosingCoupon
      title={t.repairs.finalTitle}
      body={t.repairs.finalBody}
      whatsappMessage={whatsapp}
      whatsappLabel={t.common.whatsappUs}
      third={{
        href: telUrl(shop.phone_mobile),
        label: t.fab.call,
        icon: <Phone className="h-5 w-5" aria-hidden="true" />,
      }}
    />
  );
}
