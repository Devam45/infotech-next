import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { localePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import {
  RepairClose,
  RepairHero,
  RepairSteps,
  SECTION_TITLE,
  repairTexts,
} from "../RepairSections";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ device: string }>;
}

async function deviceOr404({ params }: PageProps) {
  const device = DeviceTypeSchema.safeParse((await params).device);
  if (!device.success) notFound();
  return device.data;
}

export async function generateMetadata(props: PageProps) {
  const device = await deviceOr404(props);
  const { t } = await getI18n();
  const { title, description } = t.repairs.devices[device];
  return pageMetadata({ title, description, path: `/repairs/${device}` });
}

export default async function DeviceRepairPage(props: PageProps) {
  const device = await deviceOr404(props);
  const [{ locale }, { t, shop, fill }] = await Promise.all([getI18n(), repairTexts()]);
  const r = t.repairs;
  const d = r.devices[device];
  const url = (path: string) => `${SITE_URL}${localePath(locale, path)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: fill(d.title),
        serviceType: d.name,
        description: fill(d.description),
        url: url(`/repairs/${device}`),
        provider: { "@id": `${SITE_URL}#business` },
        areaServed: { "@type": "City", name: shop.service_area || shop.address_locality },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: t.nav.home, item: url("/") },
          { name: t.nav.repairs, item: url("/repairs") },
          { name: d.name, item: url(`/repairs/${device}`) },
        ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
      },
    ],
  };

  return (
    <div className="wall-sunset">
      <JsonLd data={jsonLd} />
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pt-16">
        <RepairHero title={d.title} intro={d.intro} whatsapp={d.whatsapp} />
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className={SECTION_TITLE}>{r.jobsTitle}</h2>
        <dl className="mt-6 grid gap-x-12 sm:grid-cols-2">
          {d.jobs.map((job) => (
            <div key={job.title} className="border-t border-ink/15 py-5">
              <dt className="text-xl font-semibold text-ink">{job.title}</dt>
              <dd className="mt-1 leading-relaxed text-ink-soft">{job.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rise mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-paper p-6 shadow-soft sm:p-10">
          <h2 className={SECTION_TITLE}>{r.timesTitle}</h2>
          <dl className="mt-6 grid gap-8 lg:grid-cols-3">
            {d.times.map((time) => (
              <div key={time.title}>
                <dt className="text-xl font-semibold text-ink">{time.title}</dt>
                <dd className="mt-1 leading-relaxed text-ink-soft">{time.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-3xl leading-relaxed text-ink">{d.note}</p>
        </div>
      </section>

      <RepairSteps />

      <nav aria-label={r.other} className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <h2 className={SECTION_TITLE}>{r.other}</h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {DeviceTypeSchema.options
            .filter((other) => other !== device)
            .map((other) => (
              <li key={other}>
                <Link
                  href={`/repairs/${other}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-[15px] font-medium text-ink shadow-soft transition-colors hover:text-brand"
                >
                  {r.devices[other].name}
                </Link>
              </li>
            ))}
        </ul>
      </nav>

      <RepairClose whatsapp={d.whatsapp} />
    </div>
  );
}
