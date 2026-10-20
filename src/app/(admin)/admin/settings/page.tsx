import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { t } = getI18n();
  // Read fresh (bypassing the page cache) so the form always shows the stored row.
  container.shopSettingsService.invalidate();
  const settings = await container.shopSettingsService.get();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.settings.title}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{t.admin.settings.subtitle}</p>
      </div>
      <SettingsForm initial={settings} />
    </div>
  );
}
