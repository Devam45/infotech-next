/**
 * POST /api/admin/workshop/videos/moment — "Find the fix in this video": where
 * a video from the job's answer shows the fix. Runs only on tap, within its
 * daily budget.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readBody, workshopRoute } from "../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MomentSchema = z.object({
  jobId: z.string().uuid(),
  videoId: z.string().min(1).max(20),
});

export async function POST(req: Request): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const body = await readBody(req, MomentSchema);
  if (body instanceof Response) return body;
  try {
    return NextResponse.json({
      moment: await ctx.service.findVideoMoment(body.jobId, body.videoId),
    });
  } catch (err) {
    return errorResponse(err, "video moment");
  }
}
