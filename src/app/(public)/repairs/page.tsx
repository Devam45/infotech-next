import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { RepairClose, RepairSteps } from "./RepairSections";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({ ...t.repairs.meta, path: "/repairs" });
}

/** The title, the machines and the 3D picture are in the layout. */
export default async function RepairsPage() {
  const { t } = await getI18n();
  return (
    <>
      <RepairSteps />
      <RepairClose whatsapp={t.wa.repair} />
    </>
  );
}
