/**
 * POST /api/admin/gallery — Create a gallery item with paired before/after images.
 * Body: multipart/form-data with "before" file, "after" file, and "payload" JSON
 * containing title, description, device_type, is_published.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const PayloadSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  device_type: z.enum(["laptop", "desktop", "printer", "cctv"]),
  is_published: z.boolean(),
});

async function requireOwner() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}

export async function POST(req: NextRequest) {
  const unauthorized = await requireOwner();
  if (unauthorized) return unauthorized;

  const form = await req.formData();
  const before = form.get("before");
  const after = form.get("after");
  const payloadRaw = form.get("payload");

  if (!(before instanceof File) || !(after instanceof File)) {
    return NextResponse.json(
      { error: "Both 'before' and 'after' image files are required" },
      { status: 400 },
    );
  }
  if (!ALLOWED_TYPES.includes(before.type) || !ALLOWED_TYPES.includes(after.type)) {
    return NextResponse.json(
      { error: "Unsupported file type — use JPEG, PNG, WebP, or GIF" },
      { status: 400 },
    );
  }

  let parsedPayload;
  try {
    parsedPayload = PayloadSchema.parse(JSON.parse(String(payloadRaw ?? "{}")));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid payload" },
      { status: 400 },
    );
  }

  try {
    const beforeBytes = Buffer.from(await before.arrayBuffer());
    const afterBytes = Buffer.from(await after.arrayBuffer());
    const item = await container.galleryService.create({
      title: parsedPayload.title,
      description: parsedPayload.description ?? null,
      device_type: parsedPayload.device_type,
      is_published: parsedPayload.is_published,
      sort_order: 0,
      before: { data: beforeBytes, contentType: before.type },
      after: { data: afterBytes, contentType: after.type },
    });
    return NextResponse.json({ item });
  } catch (err) {
    logger.error("[gallery POST] failed", { err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Create failed" },
      { status: 500 },
    );
  }
}
