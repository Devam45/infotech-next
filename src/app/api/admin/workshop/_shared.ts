/**
 * Shared pieces of the owner-only workshop routes (/api/admin/workshop/*,
 * ADR-016): the owner check, body parsing and error mapping.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { WorkshopService } from "@/core/workshop/WorkshopService";
import { checkOwner } from "@/infrastructure/auth/owner-guard";
import { container } from "@/infrastructure/container";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const invalid = () => NextResponse.json({ code: "invalid_request" }, { status: 400 });

/**
 * The signed-in owner (their email is the audit actor) and the workshop
 * service, or the response to send instead: 401/403 as ownerGuardResponse,
 * 503 when no workshop model is configured.
 */
export async function workshopRoute(): Promise<
  { actor: string; service: WorkshopService } | Response
> {
  const owner = await checkOwner();
  if (owner.status === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (owner.status !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const service = container.workshopService;
  if (!service) return NextResponse.json({ code: "workshop_unavailable" }, { status: 503 });
  return { actor: owner.user.email ?? "owner", service };
}

const IdSchema = z.string().uuid();

/** Route ids are database UUIDs; anything else is a 400, not a database error. */
export function idOr400(raw: string): string | Response {
  return IdSchema.safeParse(raw).success ? raw : invalid();
}

export async function readBody<T>(req: Request, schema: z.ZodType<T>): Promise<T | Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return invalid();
  }
  const parsed = schema.safeParse(body);
  return parsed.success ? parsed.data : invalid();
}

export function errorResponse(err: unknown, context: string): Response {
  if (err instanceof NotFoundError)
    return NextResponse.json({ code: "not_found" }, { status: 404 });
  if (err instanceof ValidationError) {
    return NextResponse.json({ code: err.message || "invalid_request" }, { status: 400 });
  }
  if (err instanceof ConflictError) return NextResponse.json({ code: "conflict" }, { status: 409 });
  logger.error(`[workshop ${context}] failed`, {
    err: err instanceof Error ? err.message : String(err),
  });
  return NextResponse.json({ code: "server_error" }, { status: 500 });
}

const SourceRefSchema = z.object({
  kind: z.enum(["repair", "forum", "video", "general"]),
  title: z.string().max(200),
  // Only web links: these are rendered as links in the admin.
  url: z
    .string()
    .max(2048)
    .url()
    .refine((u) => /^https?:\/\//i.test(u))
    .nullable(),
  recordId: z.string().uuid().nullable(),
});

/** A repair record as the owner confirms or edits it. */
export const RecordDraftBodySchema = z.object({
  device_type: z.enum(["laptop", "desktop", "printer", "cctv"]),
  brand_model: z.string().trim().min(1).max(120),
  symptom: z.string().trim().min(1).max(500),
  root_cause: z.string().trim().min(1).max(300),
  fix: z.string().trim().min(1).max(300),
  parts: z.array(z.string().trim().min(1).max(80)).max(10),
  ruled_out: z.array(z.string().trim().min(1).max(120)).max(10),
  helped: z.array(SourceRefSchema).max(6),
});
