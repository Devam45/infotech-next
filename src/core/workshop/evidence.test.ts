import { describe, expect, it } from "vitest";
import type { MemoryMatch, RepairRecord, VideoResult, WebResult } from "@/ports/IWorkshop";
import { agreement, buildEvidence, formatEvidence, resolveSources } from "./evidence";
import { ComposerOutputSchema } from "./schemas";

const record = (id: string, brand_model: string, ruled_out: string[]): RepairRecord => ({
  id,
  job_id: null,
  device_type: "laptop",
  brand_model,
  symptom: "Dead, no charging light",
  root_cause: "DC-in cable burnt at the board connector",
  fix: "Replaced the DC-in cable",
  parts: ["DC-in cable"],
  ruled_out,
  helped: [],
  suggested_rank: 1,
  confirmed_at: "2026-10-01T10:00:00Z",
  updated_at: "2026-10-01T10:00:00Z",
});
const memory: MemoryMatch[] = [
  {
    record: record("r1", "HP 15s-fq5111TU", ["power button board"]),
    similarity: 0.9,
    modelMatch: 1,
  },
  { record: record("r2", "HP 15s-fq2xxx", []), similarity: 0.8, modelMatch: 0.6 },
];
const web: WebResult[] = [
  {
    title: "HP 15s dead, no LED",
    url: "https://example.org/t/1",
    snippet: "Check the DC-in cable",
  },
];
const videos: VideoResult[] = [
  {
    videoId: "a1",
    title: "HP 15s DC jack replacement",
    channel: "Fix It Bench",
    durationSec: 872,
    url: "https://www.youtube.com/watch?v=a1",
    thumbnailUrl: null,
  },
];

describe("buildEvidence", () => {
  it("numbers evidence by kind in input order", () => {
    const ev = buildEvidence({ memory, web, videos });

    expect(ev.map((e) => e.id)).toEqual(["R1", "R2", "F1", "V1"]);
    expect(ev[0]!.text).toContain("power button board");
    expect(ev[0]!.recordId).toBe("r1");
    expect(ev[2]!.url).toBe("https://example.org/t/1");
    expect(ev[3]!.videoId).toBe("a1");
    expect(ev[3]!.durationSec).toBe(872);
  });
});

describe("resolveSources", () => {
  const ev = buildEvidence({ memory, web, videos });

  it("unknown evidence ids fall back to general", () => {
    expect(resolveSources(["F9"], ev)).toEqual([
      { kind: "general", title: "General knowledge", url: null, recordId: null },
    ]);
    expect(resolveSources([], ev)).toEqual([
      { kind: "general", title: "General knowledge", url: null, recordId: null },
    ]);
  });

  it("keeps the record id on repair sources and the url on forum sources, once each", () => {
    const sources = resolveSources(["R1", "F1", "R1"], ev);

    expect(sources).toHaveLength(2);
    expect(sources[0]).toMatchObject({ kind: "repair", recordId: "r1", url: null });
    expect(sources[1]).toMatchObject({
      kind: "forum",
      url: "https://example.org/t/1",
      recordId: null,
    });
  });
});

describe("agreement", () => {
  it("counts agreement by kind", () => {
    const ev = buildEvidence({ memory, web, videos });

    expect(agreement(resolveSources(["R1", "R2", "F1"], ev))).toEqual({
      repairs: 2,
      forum: 1,
      video: 0,
    });
    expect(agreement(resolveSources([], ev))).toEqual({ repairs: 0, forum: 0, video: 0 });
  });
});

describe("formatEvidence", () => {
  it("labels each item with its id so the model can cite it", () => {
    const text = formatEvidence(buildEvidence({ memory, web, videos }));

    expect(text).toContain("[R1]");
    expect(text).toContain("[F1]");
    expect(text).toContain("Check the DC-in cable");
    expect(text).toContain("[V1]");
  });

  it("says when there is no evidence at all", () => {
    expect(formatEvidence([])).not.toContain("[");
  });
});

describe("ComposerOutputSchema", () => {
  const cause = { cause: "DC-in cable", check: "Meter 19 V", evidence: ["R1"], warning: null };

  it("rejects a fourth cause", () => {
    const parsed = ComposerOutputSchema.safeParse({
      observation_note: "",
      nothing_specific: false,
      causes: [cause, cause, cause, cause],
      videos: [],
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts three causes", () => {
    const parsed = ComposerOutputSchema.safeParse({
      observation_note: "",
      nothing_specific: false,
      causes: [cause, cause, cause],
      videos: ["V1"],
    });
    expect(parsed.success).toBe(true);
  });
});

describe("source titles", () => {
  it("keeps source titles within 200 characters", () => {
    const longTitle = "x".repeat(300);
    const ev = buildEvidence({
      memory: [],
      web: [{ title: longTitle, url: "https://example.org/t/2", snippet: "s" }],
      videos: [],
    });

    expect(resolveSources(["F1"], ev)[0]!.title).toHaveLength(200);
  });
});
