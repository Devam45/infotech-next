"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { container } from "@/infrastructure/container";
import { requireOwner } from "@/infrastructure/auth/owner-guard";
import { auditAdmin, afterSettingsChange } from "@/infrastructure/admin-audit";
import { SHOP_SETTINGS_TAG } from "@/infrastructure/shop-settings";
import { getI18n } from "@/i18n/server";
import { ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface SettingsActionState {
  status: "idle" | "saved" | "error";
  message: string | null;
  /** Dotted path of the first invalid field, e.g. "weekly_hours.tue". */
  field?: string;
  /** Machine code for the invalid field (translated by the form). */
  code?: string;
}

export async function saveSettingsAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const owner = await requireOwner();
  const { t } = await getI18n();

  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { status: "error", message: t.admin.actions.invalid };
  }

  try {
    const before = await container.shopSettingsService.get().catch(() => null);
    await container.shopSettingsService.update(payload);
    await auditAdmin(owner, {
      action: "settings.update",
      entity_type: "shop_settings",
      entity_id: "default",
      before,
      after: payload,
    });
    await afterSettingsChange();
  } catch (err) {
    if (err instanceof ValidationError) {
      // Message format from the service: "<field.path>: <code or message>"
      const [field = "", code = ""] = err.message.split(": ");
      return { status: "error", message: t.admin.actions.invalid, field, code };
    }
    logger.error("[saveSettingsAction] failed", {
      err: err instanceof Error ? err.message : String(err),
    });
    return { status: "error", message: t.admin.common.failed };
  }

  // Settings feed every page, the JSON-LD and the assistant's prompt.
  revalidateTag(SHOP_SETTINGS_TAG);
  revalidatePath("/", "layout");
  return { status: "saved", message: t.admin.actions.settingsSaved };
}
