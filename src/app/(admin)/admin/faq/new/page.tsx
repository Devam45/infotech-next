import { getI18n } from "@/i18n/server";
import { FaqForm } from "../FaqForm";

export default function NewFaqPage() {
  const { t } = getI18n();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.faq.newTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.faq.newSubtitle}</p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
        <FaqForm />
      </div>
    </div>
  );
}
