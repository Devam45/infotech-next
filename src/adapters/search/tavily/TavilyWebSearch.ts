/**
 * Tavily implementation of IWebSearch (forum and web results for the
 * workshop assistant). Free plan: 1,000 credits a month; a basic search
 * costs 1 credit. Only Tavily's snippets are used — result pages are never
 * fetched by this server.
 */

import { ExternalServiceError } from "@/lib/errors";
import type { IWebSearch, WebResult } from "@/ports/IWorkshop";

const ENDPOINT = "https://api.tavily.com/search";
const MAX_SNIPPET_CHARS = 600;

interface TavilyResponse {
  results?: Array<{ title?: string; url?: string; content?: string }>;
}

export class TavilyWebSearch implements IWebSearch {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs = 5000,
  ) {}

  async search(query: string, maxResults: number): Promise<WebResult[]> {
    const res = await this.fetchFn(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        max_results: maxResults,
        search_depth: "basic",
        include_answer: false,
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) {
      throw new ExternalServiceError("tavily", `search failed with HTTP ${res.status}`, {
        retryable: res.status === 429 || res.status >= 500,
      });
    }
    const body = (await res.json()) as TavilyResponse;
    return (
      (body.results ?? [])
        // Only web links: they are shown as links in the admin.
        .filter((r) => r.title && r.url && /^https?:\/\//i.test(r.url))
        .map((r) => ({
          title: r.title!,
          url: r.url!,
          snippet: (r.content ?? "").slice(0, MAX_SNIPPET_CHARS),
        }))
    );
  }
}
