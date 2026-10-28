/**
 * GET /api/health
 *
 * Liveness/readiness probe. Pings each external provider with a cheap check
 * and returns a per-provider status JSON. Returns 200 when all critical
 * checks pass, 503 if any fail (so uptime monitors and Vercel can alert).
 *
 * Checks are deliberately lightweight: a single indexed DB read, a storage
 * list, and synchronous "is it wired" checks for the LLM/embedding/email
 * providers (we do NOT send a real email or spend LLM quota on every ping).
 *
 * The endpoint is public (uptime monitors), so the response carries only
 * ok/error per check; which models are configured and why a check failed
 * go to the server log.
 */

import { NextResponse } from "next/server";
import { container } from "@/infrastructure/container";
import { env } from "@/infrastructure/env";
import { logger } from "@/lib/logger";

// Always run fresh on the server; never statically cached.
export const dynamic = "force-dynamic";

type CheckStatus = "ok" | "error";

interface CheckResult {
  status: CheckStatus;
  detail?: string;
  durationMs: number;
}

/** Run a check, capturing success/failure and timing without throwing. */
async function runCheck(fn: () => Promise<void> | void): Promise<CheckResult> {
  const start = Date.now();
  try {
    await fn();
    return { status: "ok", durationMs: Date.now() - start };
  } catch (err) {
    return {
      status: "error",
      detail: err instanceof Error ? err.message : String(err),
      durationMs: Date.now() - start,
    };
  }
}

export async function GET() {
  const checks: Record<string, CheckResult> = {};

  // Database — a real round-trip: read the seeded categories.
  checks.database = await runCheck(async () => {
    const cats = await container.categoryRepository.findAllActive();
    if (cats.length === 0) throw new Error("no categories returned");
  });

  // Shop settings — every page and the assistant's prompt depend on this row.
  checks.shopSettings = await runCheck(async () => {
    await container.shopSettingsService.get();
  });

  // Storage — a lightweight list on the product-images bucket.
  checks.storage = await runCheck(async () => {
    await container.storageProvider.list("product-images");
  });

  // LLM — confirm a provider is wired/configured (no quota spend).
  checks.llm = await runCheck(() => {
    const model = container.llmProvider.getModelName();
    if (!model) throw new Error("no model configured");
  });

  // Embedding — confirm wired and dimensions sane.
  checks.embedding = await runCheck(() => {
    const dims = container.embeddingProvider.getDimensions();
    if (dims !== 768) throw new Error(`unexpected embedding dimensions: ${dims}`);
  });

  // Email — confirm a provider is configured (no real send).
  checks.email = await runCheck(() => {
    if (!env.EMAIL_PROVIDER) throw new Error("no email provider configured");
  });

  const allOk = Object.values(checks).every((c) => c.status === "ok");
  if (!allOk) logger.warn("health check degraded", { checks });

  const body = {
    status: allOk ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    checks: Object.fromEntries(
      Object.entries(checks).map(([name, { status, durationMs }]) => [
        name,
        { status, durationMs },
      ]),
    ),
  };

  return NextResponse.json(body, { status: allOk ? 200 : 503 });
}
