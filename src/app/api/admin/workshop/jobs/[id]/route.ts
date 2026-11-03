/**
 * GET /api/admin/workshop/jobs/[id] — a job with its suggestions and taps.
 */

import { NextResponse } from "next/server";
import { container } from "@/infrastructure/container";
import { errorResponse, idOr400, workshopRoute } from "../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const id = idOr400((await props.params).id);
  if (id instanceof Response) return id;
  try {
    const job = await container.workshopJobs.findById(id);
    if (!job) return NextResponse.json({ code: "not_found" }, { status: 404 });
    const suggestions = await container.workshopJobs.listSuggestions(id);
    return NextResponse.json({ job, suggestions });
  } catch (err) {
    return errorResponse(err, "get job");
  }
}
