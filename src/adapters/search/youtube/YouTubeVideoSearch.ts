/**
 * YouTube Data API v3 implementation of IVideoSearch. search.list has its own
 * free bucket of 100 calls a day; videos.list (1 unit) adds the durations the
 * "find the fix in this video" step needs.
 */

import { ExternalServiceError } from "@/lib/errors";
import type { IVideoSearch, VideoResult } from "@/ports/IWorkshop";

const API = "https://www.googleapis.com/youtube/v3";

interface SearchResponse {
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: { medium?: { url?: string } };
    };
  }>;
}

interface VideosResponse {
  items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
}

/** ISO 8601 duration ("PT14M32S", "P0D") to seconds; null when it isn't one. */
export function parseIsoDuration(iso: string): number | null {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso);
  if (!m) return null;
  const [, d, h, min, s] = m.map((part) => Number(part ?? 0));
  return d! * 86_400 + h! * 3600 + min! * 60 + s!;
}

/** The few HTML entities the API puts in titles. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export class YouTubeVideoSearch implements IVideoSearch {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs = 5000,
  ) {}

  async search(query: string, maxResults: number): Promise<VideoResult[]> {
    const found = await this.get<SearchResponse>("search", {
      part: "snippet",
      type: "video",
      maxResults: String(maxResults),
      q: query,
    });
    const items = (found.items ?? []).filter((i) => i.id?.videoId);
    if (items.length === 0) return [];

    const ids = items.map((i) => i.id!.videoId!);
    const details = await this.get<VideosResponse>("videos", {
      part: "contentDetails",
      id: ids.join(","),
    });
    const durations = new Map(
      (details.items ?? []).map((v) => [v.id, parseIsoDuration(v.contentDetails?.duration ?? "")]),
    );

    return items.map((i) => {
      const videoId = i.id!.videoId!;
      return {
        videoId,
        title: decodeEntities(i.snippet?.title ?? ""),
        channel: decodeEntities(i.snippet?.channelTitle ?? ""),
        durationSec: durations.get(videoId) ?? null,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnailUrl: i.snippet?.thumbnails?.medium?.url ?? null,
      };
    });
  }

  private async get<T>(path: string, params: Record<string, string>): Promise<T> {
    const url = new URL(`${API}/${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    url.searchParams.set("key", this.apiKey);
    const res = await this.fetchFn(url, { signal: AbortSignal.timeout(this.timeoutMs) });
    if (!res.ok) {
      throw new ExternalServiceError("youtube", `${path} failed with HTTP ${res.status}`, {
        retryable: res.status === 429 || res.status >= 500,
      });
    }
    return (await res.json()) as T;
  }
}
