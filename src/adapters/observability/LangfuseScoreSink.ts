/**
 * Langfuse adapter for IScoreSink: scores appear on the trace in the
 * Langfuse UI next to the model calls they judge.
 */

import { LangfuseClient } from "@langfuse/client";
import type { IScoreSink, TraceScore } from "@/ports/IScoreSink";
import { logger } from "@/lib/logger";

export class LangfuseScoreSink implements IScoreSink {
  private readonly client: LangfuseClient;

  constructor(config: { publicKey: string; secretKey: string; baseUrl: string }) {
    this.client = new LangfuseClient(config);
  }

  async record(score: TraceScore): Promise<void> {
    try {
      this.client.score.create({
        traceId: score.traceId,
        name: score.name,
        value: score.value,
        dataType: "NUMERIC",
        ...(score.comment && { comment: score.comment.slice(0, 500) }),
      });
      await this.client.flush();
    } catch (err) {
      logger.warn("could not send score to Langfuse", {
        name: score.name,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
