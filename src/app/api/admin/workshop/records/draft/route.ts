/**
 * POST /api/admin/workshop/records/draft — the AI-written record for a fix the
 * owner already knows, from one line. Nothing is saved until POST /records.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readBody, workshopRoute } from "../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const TextSchema = z.object({ text: z.string().trim().min(1).max(500) });

export async function POST(req: Request): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const body = await readBody(req, TextSchema);
  if (body instanceof Response) return body;
  try {
    return NextResponse.json({ draft: await ctx.service.draftKnownFix(body.text) });
  } catch (err) {
    return errorResponse(err, "draft known fix");
  }
}
