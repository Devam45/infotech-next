/**
 * Node.js-only tracing registration (OpenTelemetry NodeSDK + Langfuse).
 * Imported exclusively from src/instrumentation.ts inside a
 * NEXT_RUNTIME === "nodejs" branch, so edge bundles never include the
 * Node SDK. Runtime helpers live in ./tracing.ts.
 */

import type { ShouldExportSpan } from "@langfuse/otel";
import { logger } from "@/lib/logger";
import {
  isChatTrace,
  isTracingEnabled,
  piiMaskingSpanProcessor,
  setSpanProcessor,
  shouldExportTrace,
} from "./tracing";

export interface TracingConfig {
  publicKey?: string;
  secretKey?: string;
  baseUrl: string;
  backgroundSampleRate: number;
  environment: string;
  release?: string;
}

/** Called from instrumentation.ts (Node.js runtime only). */
export async function registerTracing(config: TracingConfig): Promise<void> {
  if (!config.publicKey || !config.secretKey) {
    logger.info("Langfuse tracing disabled (no LANGFUSE_* keys)");
    return;
  }
  if (isTracingEnabled()) return;

  const [
    { NodeSDK },
    { LangfuseSpanProcessor, isDefaultExportSpan },
    { registerTelemetry },
    { LangfuseVercelAiSdkIntegration },
  ] = await Promise.all([
    import("@opentelemetry/sdk-node"),
    import("@langfuse/otel"),
    import("ai"),
    import("@langfuse/vercel-ai-sdk"),
  ]);

  const processor = new LangfuseSpanProcessor({
    publicKey: config.publicKey,
    secretKey: config.secretKey,
    baseUrl: config.baseUrl,
    environment: config.environment,
    release: config.release,
    // Serverless functions are frozen after the response: export at once.
    exportMode: process.env.VERCEL ? "immediate" : "batched",
    shouldExportSpan: (({ otelSpan }) =>
      isDefaultExportSpan(otelSpan) &&
      shouldExportTrace(
        otelSpan.spanContext().traceId,
        isChatTrace(otelSpan.spanContext().traceId),
        config.backgroundSampleRate,
      )) satisfies ShouldExportSpan,
  });

  // Order matters: personal data is masked before Langfuse exports the span.
  new NodeSDK({ spanProcessors: [piiMaskingSpanProcessor, processor] }).start();
  registerTelemetry(new LangfuseVercelAiSdkIntegration());
  setSpanProcessor(processor);
  logger.info("Langfuse tracing enabled", { baseUrl: config.baseUrl });
}
