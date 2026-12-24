import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { SHOP_PHOTOS } from "@/lib/photos";
import { RepairClose, RepairHero, RepairSteps, repairTexts } from "./RepairSections";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({ ...t.repairs.meta, path: "/repairs" });
}

export default async function RepairsPage() {
  const { t, fill } = await repairTexts();
  const r = t.repairs;
  return (
    <div className="wall-sunset">
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[3fr_2fr] lg:px-8 lg:pt-16">
        <RepairHero title={r.title} intro={r.subtitle} whatsapp={t.wa.repair} />
        <Image
          src={SHOP_PHOTOS.shopCounter.src}
          width={SHOP_PHOTOS.shopCounter.width}
          height={SHOP_PHOTOS.shopCounter.height}
          alt={fill(t.photos.shopCounter)}
          sizes="(min-width: 1024px) 480px, 100vw"
          className="aspect-[4/3] w-full rounded-3xl bg-sheet object-cover shadow-soft"
        />
      </section>

      <section className="rise mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <h2 className="sr-only">{r.jobsTitle}</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {DeviceTypeSchema.options.map((device) => (
            <li key={device}>
              <Link
                href={`/repairs/${device}`}
                className="group flex h-full flex-col rounded-3xl bg-paper p-6 shadow-soft transition-colors hover:bg-sheet sm:p-8"
              >
                <h3 className="flex items-center justify-between gap-4 font-display text-2xl font-bold text-ink">
                  {r.devices[device].name}
                  <ArrowRight
                    className="h-6 w-6 shrink-0 text-brand transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </h3>
                <p className="mt-2 leading-relaxed text-ink-soft">
                  {fill(r.devices[device].intro)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <RepairSteps />
      <RepairClose whatsapp={t.wa.repair} />
    </div>
  );
}
