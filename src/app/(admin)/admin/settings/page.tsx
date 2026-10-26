import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { getOwner, verifiedFactors } from "@/infrastructure/auth/owner-guard";
import { SettingsForm } from "./SettingsForm";
import { TwoStepPanel } from "./TwoStepPanel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { t } = await getI18n();
  // Read fresh (bypassing the page cache) so the form always shows the stored row.
  container.shopSettingsService.invalidate();
  const [settings, owner] = await Promise.all([container.shopSettingsService.get(), getOwner()]);
  const factors = owner
    ? verifiedFactors(owner).map((f) => ({ id: f.id, createdAt: f.created_at }))
    : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.settings.title}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{t.admin.settings.subtitle}</p>
      </div>
      <TwoStepPanel factors={factors} />
      <SettingsForm initial={settings} />
    </div>
  );
}
