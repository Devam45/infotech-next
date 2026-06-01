import { NextResponse } from "next/server";
import { container } from "@/infrastructure/container";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string; imageId: string } },
) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await container.productImageService.remove(params.imageId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error("[delete image] failed", { params, err });
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
