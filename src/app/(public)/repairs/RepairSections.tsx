/** The parts every repair page shares: headline with contact buttons, the steps, the close. */

import { Phone } from "lucide-react";
import { ClosingCoupon } from "@/components/public/ClosingCoupon";
import type { StoryMachine } from "@/components/public/repairs/InsideOut";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { getShopSettings } from "@/infrastructure/shop-settings";
import { seoVars } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";
import { telUrl } from "@/lib/shop";

export const SECTION_TITLE = "t-section text-balance font-display";

/** The visitor's texts, and a function that fills in the shop's own facts. */
export async function repairTexts() {
  const [shop, { t }] = await Promise.all([getShopSettings(), getI18n()]);
  const vars = { ...seoVars(shop), owner: shop.owner_name.split(" ")[0] ?? shop.owner_name };
  return { t, shop, fill: (text: string) => interpolate(text, vars) };
}

/** The machines with their repairs, for the 3D scene. */
export async function storyMachines(): Promise<StoryMachine[]> {
  const { t, fill } = await repairTexts();
  return DeviceTypeSchema.options.map((device) => {
    const { name, title, intro, whatsapp, jobs } = t.repairs.devices[device];
    return { device, name, title: fill(title), intro: fill(intro), whatsapp, jobs };
  });
}

export async function RepairSteps() {
  const { t, fill } = await repairTexts();
  return (
    <section className="bg-sand px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <h2 className={SECTION_TITLE}>{t.repairs.stepsTitle}</h2>
        <ol className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {t.repairs.steps.map((step) => (
            <li key={step.title} className="max-w-[52ch]">
              <h3 className="t-item font-display">{fill(step.title)}</h3>
              <p className="mt-2 text-lg text-ink-soft">{fill(step.body)}</p>
            </li>
          ))}
        </ol>
      </div>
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
        icon: <Phone aria-hidden="true" />,
      }}
    />
  );
}
