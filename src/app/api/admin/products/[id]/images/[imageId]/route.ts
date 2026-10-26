import { NextResponse } from "next/server";
import { container } from "@/infrastructure/container";
import { ownerGuardResponse } from "@/infrastructure/auth/owner-guard";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string; imageId: string }> },
) {
  const params = await props.params;
  const unauthorized = await ownerGuardResponse();
  if (unauthorized) return unauthorized;

  try {
    await container.productImageService.remove(params.imageId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error("[delete image] failed", { params, err });
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
