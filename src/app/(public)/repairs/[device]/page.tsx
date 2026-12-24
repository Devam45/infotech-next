import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { SITE_URL, pageMetadata } from "@/infrastructure/seo";
import { localePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { RepairClose, RepairSteps, SECTION_TITLE, repairTexts } from "../RepairSections";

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
    <>
      <JsonLd data={jsonLd} />
      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className={SECTION_TITLE}>{r.timesTitle}</h2>
          <dl className="mt-10 grid gap-5 lg:grid-cols-3">
            {d.times.map((time) => (
              <div key={time.title} className="surface p-6 sm:p-8">
                <dt className="font-display text-2xl text-brand sm:text-3xl">{time.title}</dt>
                <dd className="mt-3 text-lg">{time.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-3xl text-lg">{d.note}</p>
        </div>
      </section>

      <RepairSteps />

      <nav aria-label={r.other} className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
          <h2 className="mr-4 font-display text-3xl">{r.other}</h2>
          {DeviceTypeSchema.options
            .filter((other) => other !== device)
            .map((other) => (
              <Link key={other} href={`/repairs/${other}`} className="btn btn-line">
                {r.devices[other].name}
              </Link>
            ))}
        </div>
      </nav>

      <RepairClose whatsapp={d.whatsapp} />
    </>
  );
}
