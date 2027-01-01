import { waitUntil } from "@vercel/functions";

/** Keep the serverless function alive for background work after the response. */
export function runAfterResponse(work: Promise<unknown>): void {
  const safe = work.catch(() => undefined);
  try {
    waitUntil(safe);
  } catch {
    void safe;
  }
}
