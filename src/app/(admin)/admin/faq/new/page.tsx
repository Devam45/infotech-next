import { getI18n } from "@/i18n/server";
import { FaqForm } from "../FaqForm";

export default async function NewFaqPage() {
  const { t } = await getI18n();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.faq.newTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.faq.newSubtitle}</p>
      </div>
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <FaqForm />
      </div>
    </div>
  );
}
