import { getI18n } from "@/i18n/server";
import { PrivacyRequests } from "./PrivacyRequests";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const { t } = await getI18n();
  const p = t.admin.privacy;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{p.title}</h1>
        <p className="text-sm text-muted-foreground">{p.subtitle}</p>
      </div>
      <PrivacyRequests />
      <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted-foreground">
        <li>{p.respondNote}</li>
        <li>{p.retentionNote}</li>
      </ul>
    </div>
  );
}
