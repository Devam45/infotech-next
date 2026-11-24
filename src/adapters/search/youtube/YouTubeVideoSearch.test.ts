import { describe, expect, it } from "vitest";
import { ExternalServiceError } from "@/lib/errors";
import { YouTubeVideoSearch, decodeEntities, parseIsoDuration } from "./YouTubeVideoSearch";

/** A fetch double that answers each request in turn and records the URLs. */
function scriptedFetch(answers: Array<{ status: number; body: unknown }>) {
  const urls: URL[] = [];
  const fn = (async (url: string | URL) => {
    urls.push(new URL(String(url)));
    const next = answers.shift();
    if (!next) throw new Error("unexpected request");
    return new Response(JSON.stringify(next.body), { status: next.status });
  }) as typeof fetch;
  return { fn, urls };
}

// Shapes of real search.list and videos.list responses (YouTube Data API v3).
const searchItem = (videoId: string, title: string) => ({
  kind: "youtube#searchResult",
  id: { kind: "youtube#video", videoId },
  snippet: {
    title,
    channelTitle: "Fix It Bench",
    publishedAt: "2025-04-01T10:00:00Z",
    thumbnails: {
      default: { url: `https://i.ytimg.com/vi/${videoId}/default.jpg` },
      medium: { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
    },
  },
});
const videoItem = (id: string, duration: string) => ({
  kind: "youtube#video",
  id,
  contentDetails: { duration },
});

describe("parseIsoDuration", () => {
  it("handles hours, minutes, seconds and junk", () => {
    expect(parseIsoDuration("PT14M32S")).toBe(872);
    expect(parseIsoDuration("PT1H2M")).toBe(3720);
    expect(parseIsoDuration("PT45S")).toBe(45);
    expect(parseIsoDuration("P0D")).toBe(0);
    expect(parseIsoDuration("x")).toBeNull();
  });
});

describe("decodeEntities", () => {
  it("decodes the HTML entities YouTube puts in titles", () => {
    expect(decodeEntities("Fix &amp; Repair &#39;HP&#39; &quot;15s&quot;")).toBe(
      "Fix & Repair 'HP' \"15s\"",
    );
  });
});

describe("YouTubeVideoSearch", () => {
  it("searches videos, then fetches their durations", async () => {
    const { fn, urls } = scriptedFetch([
      {
        status: 200,
        body: {
          items: [searchItem("a1", "HP 15s no power &amp; fix"), searchItem("b2", "DC jack")],
        },
      },
      {
        status: 200,
        body: { items: [videoItem("a1", "PT14M32S"), videoItem("b2", "PT45S")] },
      },
    ]);

    const videos = await new YouTubeVideoSearch("yt-test", fn).search("hp 15s no power", 3);

    expect(urls).toHaveLength(2);
    expect(urls[0]!.origin + urls[0]!.pathname).toBe(
      "https://www.googleapis.com/youtube/v3/search",
    );
    expect(Object.fromEntries(urls[0]!.searchParams)).toEqual({
      part: "snippet",
      type: "video",
      maxResults: "3",
      q: "hp 15s no power",
      key: "yt-test",
    });
    expect(urls[1]!.pathname).toBe("/youtube/v3/videos");
    expect(urls[1]!.searchParams.get("part")).toBe("contentDetails");
    expect(urls[1]!.searchParams.get("id")).toBe("a1,b2");
    expect(videos[0]).toEqual({
      videoId: "a1",
      title: "HP 15s no power & fix",
      channel: "Fix It Bench",
      durationSec: 872,
      url: "https://www.youtube.com/watch?v=a1",
      thumbnailUrl: "https://i.ytimg.com/vi/a1/mqdefault.jpg",
    });
    expect(videos[1]!.durationSec).toBe(45);
  });

  it("skips the duration lookup when nothing is found", async () => {
    const { fn, urls } = scriptedFetch([{ status: 200, body: { items: [] } }]);

    expect(await new YouTubeVideoSearch("yt-test", fn).search("nothing", 3)).toEqual([]);
    expect(urls).toHaveLength(1);
  });

  it("throws ExternalServiceError when the search call fails", async () => {
    const { fn } = scriptedFetch([{ status: 403, body: { error: { message: "quotaExceeded" } } }]);

    await expect(new YouTubeVideoSearch("yt-test", fn).search("hp", 3)).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });
});
