import { container } from "@/infrastructure/container";
import { getI18n } from "@/i18n/server";
import { viewOfAction } from "@/core/copilot/CopilotService";
import { logger } from "@/lib/logger";
import { CopilotClient } from "./CopilotClient";

export const dynamic = "force-dynamic";

export default async function CopilotPage() {
  const { t } = await getI18n();
  const pending = await container.copilotActions
    .listRecent(20, "proposed")
    .catch((err: unknown) => {
      logger.warn("could not load pending copilot proposals", {
        err: err instanceof Error ? err.message : String(err),
      });
      return [];
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.copilot.title}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.copilot.subtitle}</p>
      </div>
      <CopilotClient pending={pending.map(viewOfAction)} />
    </div>
  );
}
