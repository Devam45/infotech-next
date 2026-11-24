/**
 * PATCH  /api/admin/workshop/records/[id] — edit a record (re-embedded, audited).
 * DELETE /api/admin/workshop/records/[id] — delete a wrong record (audited).
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import {
  RecordDraftBodySchema,
  errorResponse,
  idOr400,
  readBody,
  workshopRoute,
} from "../../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const id = idOr400((await props.params).id);
  if (id instanceof Response) return id;
  const body = await readBody(req, z.object({ draft: RecordDraftBodySchema }));
  if (body instanceof Response) return body;
  try {
    return NextResponse.json({ record: await ctx.service.updateRecord(id, body.draft, ctx.actor) });
  } catch (err) {
    return errorResponse(err, "update record");
  }
}

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const id = idOr400((await props.params).id);
  if (id instanceof Response) return id;
  try {
    await ctx.service.deleteRecord(id, ctx.actor);
    return new Response(null, { status: 204 });
  } catch (err) {
    return errorResponse(err, "delete record");
  }
}
