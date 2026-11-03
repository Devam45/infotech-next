/**
 * PATCH /api/admin/workshop/suggestions/[id] — Found it / Ruled out on one
 * suggested cause (null clears the tap). The next answer on the job uses it.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, idOr400, readBody, workshopRoute } from "../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OutcomeSchema = z.object({ outcome: z.enum(["found", "ruled_out"]).nullable() });

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const id = idOr400((await props.params).id);
  if (id instanceof Response) return id;
  const body = await readBody(req, OutcomeSchema);
  if (body instanceof Response) return body;
  try {
    return NextResponse.json({ suggestion: await ctx.service.setOutcome(id, body.outcome) });
  } catch (err) {
    return errorResponse(err, "set outcome");
  }
}
