/**
 * POST /api/admin/workshop/jobs/[id]/confirm — store the confirmed record in
 * shop memory and close the job; a job from Inbox also marks that repair
 * Completed (audited). Safe to repeat.
 */

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  RecordDraftBodySchema,
  errorResponse,
  idOr400,
  readBody,
  workshopRoute,
} from "../../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ConfirmSchema = z.object({
  draft: RecordDraftBodySchema,
  suggestedRank: z.number().int().min(1).max(3).nullable(),
});

export async function POST(
  req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const jobId = idOr400((await props.params).id);
  if (jobId instanceof Response) return jobId;
  const body = await readBody(req, ConfirmSchema);
  if (body instanceof Response) return body;
  try {
    const { record, ticketCompleted } = await ctx.service.confirmRecord(
      jobId,
      body.draft,
      body.suggestedRank,
      ctx.actor,
    );
    if (ticketCompleted) {
      revalidatePath("/admin/inbox");
      revalidatePath("/admin", "layout");
    }
    return NextResponse.json({ record });
  } catch (err) {
    return errorResponse(err, "confirm record");
  }
}
