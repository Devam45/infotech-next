import { describe, expect, it } from "vitest";
import { ExternalServiceError } from "@/lib/errors";
import { TavilyWebSearch } from "./TavilyWebSearch";

/** A fetch double that records each request and answers with the given JSON. */
function fakeFetch(status: number, body: unknown) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fn = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { fn, calls };
}

// Shape of a real Tavily /search response (docs.tavily.com, 2026-11).
const tavilyResult = (content: string) => ({
  title: "HP 15s no power fix",
  url: "https://example.org/forum/hp-15s-no-power",
  content,
  score: 0.81,
  raw_content: null,
});

describe("TavilyWebSearch", () => {
  it("sends a basic search with the bearer key", async () => {
    const { fn, calls } = fakeFetch(200, { query: "q", results: [], response_time: 0.4 });

    await new TavilyWebSearch("tvly-test", fn).search("hp 15s no power", 5);

    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://api.tavily.com/search");
    expect(calls[0]!.init.method).toBe("POST");
    expect(new Headers(calls[0]!.init.headers).get("authorization")).toBe("Bearer tvly-test");
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({
      query: "hp 15s no power",
      max_results: 5,
      search_depth: "basic",
      include_answer: false,
    });
  });

  it("maps results and trims snippets to 600 characters", async () => {
    const { fn } = fakeFetch(200, { results: [tavilyResult("x".repeat(900))] });

    const results = await new TavilyWebSearch("tvly-test", fn).search("hp 15s no power", 5);

    expect(results).toEqual([
      {
        title: "HP 15s no power fix",
        url: "https://example.org/forum/hp-15s-no-power",
        snippet: "x".repeat(600),
      },
    ]);
  });

  it("throws ExternalServiceError on a non-2xx answer", async () => {
    const { fn } = fakeFetch(429, { detail: "rate limited" });

    await expect(new TavilyWebSearch("tvly-test", fn).search("hp 15s", 5)).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });
});

describe("TavilyWebSearch links", () => {
  it("keeps only http(s) result links", async () => {
    const { fn } = fakeFetch(200, {
      results: [
        { ...tavilyResult("ok"), url: "https://example.org/a" },
        { ...tavilyResult("bad"), url: "javascript:alert(1)" },
        { ...tavilyResult("ftp"), url: "ftp://example.org/b" },
      ],
    });

    const results = await new TavilyWebSearch("tvly-test", fn).search("q", 5);

    expect(results.map((r) => r.url)).toEqual(["https://example.org/a"]);
  });
});
