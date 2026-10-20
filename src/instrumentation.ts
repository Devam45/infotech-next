/**
 * Next.js instrumentation hook — runs once per server instance.
 * Starts Langfuse tracing (ADR-011) when LANGFUSE_* keys are configured.
 *
 * The Node-only import sits inside the runtime check so the edge build
 * drops it (webpack eliminates the dead branch).
 */

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const [{ registerTracing }, { env }] = await Promise.all([
      import("@/infrastructure/observability/register-tracing"),
      import("@/infrastructure/env"),
    ]);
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
