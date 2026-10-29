/**
 * POST /api/admin/gallery — Create a gallery item with paired before/after images.
 * Body: multipart/form-data with "before" file, "after" file, and "payload" JSON
 * containing title, description, device_type, is_published.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { ownerGuardResponse } from "@/infrastructure/auth/owner-guard";
import { logger } from "@/lib/logger";
import { readImageUpload } from "@/lib/image-upload";

export const dynamic = "force-dynamic";

const PayloadSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  device_type: z.enum(["laptop", "desktop", "printer", "cctv"]),
  is_published: z.boolean(),
});

export async function POST(req: NextRequest) {
  const unauthorized = await ownerGuardResponse();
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
  const [beforeImage, afterImage] = await Promise.all([
    readImageUpload(before),
    readImageUpload(after),
  ]);
  if ("error" in beforeImage) {
    return NextResponse.json({ error: beforeImage.error }, { status: beforeImage.status });
  }
  if ("error" in afterImage) {
    return NextResponse.json({ error: afterImage.error }, { status: afterImage.status });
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
    const item = await container.galleryService.create({
      title: parsedPayload.title,
      description: parsedPayload.description ?? null,
      device_type: parsedPayload.device_type,
      is_published: parsedPayload.is_published,
      sort_order: 0,
      before: beforeImage,
      after: afterImage,
    });
    return NextResponse.json({ item });
  } catch (err) {
    logger.error("[gallery POST] failed", { err });
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
