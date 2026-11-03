/**
 * GET  /api/admin/workshop/jobs — open workshop jobs, most recent first.
 * POST /api/admin/workshop/jobs — start a job, optionally from an Inbox repair.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { container } from "@/infrastructure/container";
import { errorResponse, readBody, workshopRoute } from "../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPEN_JOBS = 20;
const StartSchema = z.object({ ticketId: z.string().uuid().nullish() });

export async function GET(): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  try {
    return NextResponse.json({ jobs: await container.workshopJobs.listOpen(OPEN_JOBS) });
  } catch (err) {
    return errorResponse(err, "list jobs");
  }
}

export async function POST(req: Request): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const body = await readBody(req, StartSchema);
  if (body instanceof Response) return body;
  try {
    const job = await ctx.service.startJob({ ticketId: body.ticketId ?? null });
    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "start job");
  }
}
