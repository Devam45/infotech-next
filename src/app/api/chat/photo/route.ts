/**
 * POST /api/chat/photo — says what a customer's photo of a problem shows.
 * Body: multipart/form-data with "file" and "locale". Nothing is stored: the
 * chat puts the words into the customer's message and sends that as usual.
 */

import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { isLocale } from "@/i18n/config";
import { extractClientIp } from "@/lib/http-utils";
import { readImageUpload } from "@/lib/image-upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const refuse = (code: string, status: number) => NextResponse.json({ code }, { status });

export async function POST(req: NextRequest) {
  const mine = await container.chatPhotoLimiter.check(extractClientIp(req));
  if (!mine.allowed) return refuse("rate_limited", 429);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return refuse("bad_image", 400);
  const upload = await readImageUpload(file);
  if ("error" in upload) return refuse("bad_image", upload.status);

  const reader = container.faultPhotoReader;
  const paused = await container.shopSettingsService.get().then(
    (s) => s.assistant_enabled === false,
    () => false,
  );
  if (!reader || paused) return refuse("unavailable", 503);

  // All visitors together: reading a photo uses up the same free calls a day
  // as understanding a chat message.
  const all = await container.chatPhotoDayLimiter.check("all");
  if (!all.allowed) return refuse("unavailable", 503);

  const locale = form?.get("locale");
  const result = await reader.read(upload, isLocale(locale) ? locale : "en");
  if (result.status === "read") return NextResponse.json(result.finding);
  return refuse(result.status, result.status === "not_machine" ? 422 : 503);
}
