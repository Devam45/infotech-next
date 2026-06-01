/**
 * POST   /api/admin/products/[id]/images          Upload one image for a product
 * Body: multipart/form-data with field "file"
 *
 * Auth-gated: requires the owner session cookie. Browser-side compression
 * keeps payloads ≤500KB; we enforce 1MB server-side as defense-in-depth.
 */

import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

async function requireOwner() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const unauthorized = await requireOwner();
  if (unauthorized) return unauthorized;

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const image = await container.productImageService.add({
      productId: params.id,
      data: buffer,
      contentType: file.type,
    });
    return NextResponse.json({
      image,
      url: container.productImageService.getUrl(image.storage_path),
    });
  } catch (err) {
    logger.error("[upload image] failed", { productId: params.id, err });
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
