/**
 * PATCH /api/admin/gallery/[id]  — Toggle publish state.
 * DELETE /api/admin/gallery/[id] — Remove item + its storage blobs.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PatchSchema = z.object({ is_published: z.boolean() });

async function requireOwner() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const unauthorized = await requireOwner();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const parsed = PatchSchema.parse(body);
    const updated = await container.galleryService.setPublished(params.id, parsed.is_published);
    return NextResponse.json({ item: updated });
  } catch (err) {
    logger.error("[gallery PATCH] failed", { params, err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const unauthorized = await requireOwner();
  if (unauthorized) return unauthorized;

  try {
    await container.galleryService.remove(params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error("[gallery DELETE] failed", { params, err });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 },
    );
  }
}
