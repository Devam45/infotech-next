/**
 * POST /api/admin/workshop/jobs/[id]/draft — the AI-written repair record for
 * a finished job, from the owner's one line ("What fixed it?"). Nothing is
 * saved until /confirm.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, idOr400, readBody, workshopRoute } from "../../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const DraftSchema = z.object({ fixedIt: z.string().trim().min(1).max(500) });

export async function POST(
  req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const jobId = idOr400((await props.params).id);
  if (jobId instanceof Response) return jobId;
  const body = await readBody(req, DraftSchema);
  if (body instanceof Response) return body;
  try {
    return NextResponse.json(await ctx.service.draftRecord(jobId, body.fixedIt));
  } catch (err) {
    return errorResponse(err, "draft record");
  }
}
