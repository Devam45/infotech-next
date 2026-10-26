import { notFound } from "next/navigation";
import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { FaqForm } from "../FaqForm";

export default async function EditFaqPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { t } = await getI18n();
  const faq = await container.faqRepository.findById(params.id);
  if (!faq) notFound();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.faq.editTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.faq.editSubtitle}</p>
      </div>
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <FaqForm initial={faq} />
      </div>
    </div>
  );
}
