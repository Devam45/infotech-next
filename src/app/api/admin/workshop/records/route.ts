/**
 * GET  /api/admin/workshop/records?q=&page= — shop memory, newest first, or the
 *      closest records to a search by meaning.
 * POST /api/admin/workshop/records — save a fix the owner already knows (from
 *      /records/draft, after he checks it).
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { RecordDraftBodySchema, errorResponse, readBody, workshopRoute } from "../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const QuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export async function GET(req: Request): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const params = new URL(req.url).searchParams;
  const query = QuerySchema.safeParse({
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  });
  if (!query.success) return NextResponse.json({ code: "invalid_request" }, { status: 400 });
  try {
    const records = await ctx.service.listRecords({
      query: query.data.q,
      limit: PAGE_SIZE,
      offset: (query.data.page - 1) * PAGE_SIZE,
    });
    return NextResponse.json({ records });
  } catch (err) {
    return errorResponse(err, "list records");
  }
}

export async function POST(req: Request): Promise<Response> {
  const ctx = await workshopRoute();
  if (ctx instanceof Response) return ctx;
  const body = await readBody(req, z.object({ draft: RecordDraftBodySchema }));
  if (body instanceof Response) return body;
  try {
    const record = await ctx.service.saveKnownFix(body.draft, ctx.actor);
    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "add record");
  }
}
