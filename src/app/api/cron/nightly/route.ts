/**
 * GET /api/cron/nightly — the daily quality and maintenance run
 * (NightlyJobService). Triggered by Vercel Cron (vercel.json), which sends
 * "Authorization: Bearer <CRON_SECRET>". Without CRON_SECRET configured the
 * endpoint is disabled, so it can never be triggered publicly.
 */

import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/infrastructure/container";
import { env } from "@/infrastructure/env";
import { flushTracesLater } from "@/infrastructure/observability/tracing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Budgets (NIGHTLY_*) keep a run well inside this limit.
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: NextRequest): Promise<Response> {
  if (!authorized(req)) {
    return NextResponse.json({ code: "unauthorized" }, { status: 401 });
  }
  const summary = await container.createNightlyJob().run();
  flushTracesLater();
  return NextResponse.json({ ok: summary.errors.length === 0, ...summary });
}
