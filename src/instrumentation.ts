/**
 * Next.js instrumentation hook — runs once per server instance.
 * Starts Langfuse tracing (ADR-011) when LANGFUSE_* keys are configured, and
 * keeps server warnings and errors for the admin Insights page.
 *
 * The Node-only import sits inside the runtime check so the edge build
 * drops it (webpack eliminates the dead branch).
 */

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const [{ registerTracing }, { env }, { registerServerErrorLog }] = await Promise.all([
      import("@/infrastructure/observability/register-tracing"),
      import("@/infrastructure/env"),
      import("@/infrastructure/observability/error-log"),
    ]);
    // Live site only: local runs and previews share the database and would
    // mix their noise into the owner's view.
    if (process.env.VERCEL_ENV === "production") {
      await registerServerErrorLog(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? null);
    }
    await registerTracing({
      publicKey: env.LANGFUSE_PUBLIC_KEY,
      secretKey: env.LANGFUSE_SECRET_KEY,
      baseUrl: env.LANGFUSE_BASE_URL,
      backgroundSampleRate: env.LANGFUSE_BACKGROUND_SAMPLE_RATE,
      environment: process.env.VERCEL_ENV ?? env.NODE_ENV,
      release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12),
    });
  }
}

/**
 * Errors Next catches itself (a crashing page, route handler or server
 * action) go through the logger, so they reach the error log too.
 */
export async function onRequestError(
  err: unknown,
  request: { path: string },
  context: { routeType: string },
): Promise<void> {
  const { logger } = await import("@/lib/logger");
  logger.error("request failed", { err, path: request.path, routeType: context.routeType });
}
