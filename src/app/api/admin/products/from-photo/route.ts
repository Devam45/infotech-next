/**
 * POST /api/admin/products/from-photo — drafts a new listing from photos.
 * Body: multipart/form-data with 1–2 "file" fields. Saves nothing: the draft
 * goes into the form, and the owner checks and saves it.
 */

import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { ownerGuardResponse } from "@/infrastructure/auth/owner-guard";
import { readImageUpload } from "@/lib/image-upload";
import { MAX_PRODUCT_PHOTOS, type ProductPhoto } from "@/ports/IProductPhotoReader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const unauthorized = await ownerGuardResponse();
  if (unauthorized) return unauthorized;

  const files = (await req.formData()).getAll("file").filter((f) => f instanceof File);
  if (files.length === 0 || files.length > MAX_PRODUCT_PHOTOS)
    return NextResponse.json({ code: "invalid_request" }, { status: 400 });

  const photos: ProductPhoto[] = [];
  for (const file of files) {
    const upload = await readImageUpload(file);
    if ("error" in upload)
      return NextResponse.json({ code: "bad_image" }, { status: upload.status });
    photos.push(upload);
  }

  const reader = container.productPhotoReader;
  const categories = await container.categoryRepository.findAllActive();
  const result = reader
    ? await reader.read(photos, categories)
    : { status: "unavailable" as const };
  if (result.status !== "read") {
    return NextResponse.json(
      { code: result.status },
      { status: result.status === "no_product" ? 422 : 503 },
    );
  }

  const { categorySlug, ...draft } = result.draft;
  return NextResponse.json({
    ...draft,
    category_id: categories.find((c) => c.slug === categorySlug)?.id ?? null,
  });
}
