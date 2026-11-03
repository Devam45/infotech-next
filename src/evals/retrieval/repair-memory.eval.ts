/**
 * Shop memory retrieval eval (workshop assistant, ADR-016).
 *
 * Embeds 12 repair records and owner-style questions (some in Hinglish) with
 * the real embedding model and checks that the right past repair comes back
 * in the top 3. It also checks that WORKSHOP_MEMORY_MIN_SIMILARITY sits
 * between the questions that should match and those that shouldn't, and
 * prints both numbers so the threshold can be recalibrated.
 *
 * Meaning only: the model-number term (pg_trgm) is covered by
 * infrastructure/db/tests/0011_workshop.test.sql.
 *
 * Run with: pnpm eval:retrieval   ·   Requires: GEMINI_API_KEY
 */

import { describe, expect, it } from "vitest";
import { recordEmbeddingText } from "@/core/workshop/evidence";
import { container } from "@/infrastructure/container";
import { env } from "@/infrastructure/env";
import type { RepairRecordDraft } from "@/ports/IWorkshop";

const rec = (
  device_type: RepairRecordDraft["device_type"],
  brand_model: string,
  symptom: string,
  root_cause: string,
  fix: string,
): RepairRecordDraft => ({
  device_type,
  brand_model,
  symptom,
  root_cause,
  fix,
  parts: [],
  ruled_out: [],
  helped: [],
});

const RECORDS: RepairRecordDraft[] = [
  rec(
    "laptop",
    "HP 15s-fq5111TU",
    "Dead, no charging light",
    "DC-in cable burnt at the board connector",
    "Replaced the DC-in cable",
  ),
  rec(
    "laptop",
    "Dell Inspiron 3511",
    "Some keys not typing, one row dead",
    "Keyboard ribbon loose in the ZIF connector",
    "Reseated the keyboard ribbon",
  ),
  rec(
    "laptop",
    "Lenovo IdeaPad 3 15ITL6",
    "Screen flickers, external monitor fine",
    "eDP display cable worn at the hinge",
    "Replaced the eDP cable",
  ),
  rec(
    "laptop",
    "HP Pavilion 15",
    "Trackpad pushed up, gap at the palmrest",
    "Swollen battery",
    "Replaced the battery",
  ),
  rec(
    "laptop",
    "Asus Vivobook X515EA",
    "Stuck on the ASUS logo after a power cut",
    "Embedded controller stuck after power loss",
    "EC reset, then BIOS defaults",
  ),
  rec(
    "printer",
    "Canon LBP2900",
    "Paper jam light on with no paper inside",
    "Paper exit sensor flag stuck",
    "Freed and re-sprung the exit sensor flag",
  ),
  rec(
    "printer",
    "HP LaserJet P1108",
    "Faded print on one side of the page",
    "Toner low and unevenly spread",
    "Replaced the toner cartridge",
  ),
  rec(
    "cctv",
    "CP Plus DVR",
    "No video on one channel only",
    "Corroded BNC connector at the camera end",
    "Replaced the BNC connector",
  ),
  rec(
    "cctv",
    "Hikvision bullet camera",
    "Image goes black at night",
    "IR LEDs failed",
    "Replaced the camera's IR board",
  ),
  rec(
    "desktop",
    "H510 board, i5-10400",
    "Fans spin, no display, no beeps",
    "One RAM stick faulty",
    "Removed the faulty RAM stick",
  ),
  rec(
    "desktop",
    "Gigabyte B450 build",
    "Restarts under load while gaming",
    "Weak power supply",
    "Replaced the PSU with a 550 W unit",
  ),
  rec(
    "laptop",
    "Acer Aspire 5 A515-56",
    "Wi-Fi missing after a Windows update",
    "Wi-Fi driver replaced by a generic one",
    "Installed Intel's Wi-Fi driver",
  ),
];

/** Owner-style questions and the record each should find. */
const QUERIES: Array<[string, number]> = [
  ["hp 15s laptop totally dead no led", 0],
  ["inspiron 3511 keyboard few keys not working", 1],
  ["ideapad 3 display flickering but hdmi monitor ok", 2],
  ["pavilion ka touchpad upar uth gaya hai, body phool rahi hai", 3],
  ["vivobook hangs at logo after electricity went", 4],
  ["lbp2900 shows jam but no paper stuck", 5],
  ["laserjet printing light on the left side", 6],
  ["dvr one camera no picture, rest working", 7],
  ["hikvision cam goes black in the dark", 8],
  ["pc no display fans running h510", 9],
  ["computer game khelte waqt restart ho raha hai", 10],
  ["acer laptop me wifi option hi nahi aa raha update ke baad", 11],
];

/** Questions about devices or faults that are not in memory. */
/**
 * Same model, different fault: these must not show as "Seen before" for the
 * record of that model (the likeliest misleading match), [question, record].
 */
const SAME_MODEL_OTHER_FAULT: Array<[string, number]> = [
  ["hp 15s fq5111tu keyboard not working", 0],
  ["inspiron 3511 screen flickering", 1],
  ["lbp2900 printing faded pages", 5],
  ["hikvision camera not recording to the dvr", 8],
];

const NO_MATCH = [
  "macbook air keyboard backlight not working",
  "samsung galaxy phone screen replacement",
  "epson l3110 ink not coming, nozzle check blank",
  "nvr hard disk not detected",
];

const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i]!, 0);

describe("shop memory retrieval (repair records)", () => {
  let recordVectors: number[][] = [];
  const ranked = new Map<string, Array<{ index: number; similarity: number }>>();

  async function rank(query: string) {
    if (recordVectors.length === 0) {
      recordVectors = await container.embeddingProvider.embedBatch(
        RECORDS.map(recordEmbeddingText),
      );
    }
    const q = await container.embeddingProvider.embed(query);
    const order = recordVectors
      .map((v, index) => ({ index, similarity: dot(q, v) }))
      .sort((a, b) => b.similarity - a.similarity);
    ranked.set(query, order);
    return order;
  }

  it("finds the right past repair in the top 3", async () => {
    let hits = 0;
    for (const [query, expected] of QUERIES) {
      const order = await rank(query);
      const position = order.findIndex((r) => r.index === expected);
      if (position >= 0 && position < 3) hits++;
      console.log(
        `${position === 0 ? "TOP1" : position < 3 ? "TOP3" : "MISS"} ${order[0]!.similarity.toFixed(3)} "${query}" → #${position + 1}`,
      );
    }
    console.log(`top-3 hits: ${hits}/${QUERIES.length}`);
    expect(hits).toBeGreaterThanOrEqual(10);
  }, 120_000);

  it("threshold separates matches from non-matches", async () => {
    const correctTop1 = QUERIES.filter(
      ([q, expected]) => ranked.get(q)?.[0]?.index === expected,
    ).map(([q]) => ranked.get(q)![0]!.similarity);
    const noMatchTop1: number[] = [];
    for (const query of NO_MATCH) noMatchTop1.push((await rank(query))[0]!.similarity);
    const minCorrectTop1 = Math.min(...correctTop1);
    const maxNoMatch = Math.max(...noMatchTop1);
    const top1 = (q: string) => {
      const best = ranked.get(q)![0]!;
      return `${best.similarity.toFixed(3)} → ${RECORDS[best.index]!.brand_model}  "${q}"`;
    };
    // Vitest shows this output when the test fails, which is when it is needed.
    console.log(
      [
        `minCorrectTop1=${minCorrectTop1.toFixed(3)} maxNoMatch=${maxNoMatch.toFixed(3)} ` +
          `WORKSHOP_MEMORY_MIN_SIMILARITY=${env.WORKSHOP_MEMORY_MIN_SIMILARITY}`,
        "should match:",
        ...QUERIES.map(([q]) => `  ${top1(q)}`),
        "should not match:",
        ...NO_MATCH.map((q) => `  ${top1(q)}`),
      ].join("\n"),
    );
    expect(env.WORKSHOP_MEMORY_MIN_SIMILARITY).toBeGreaterThan(maxNoMatch);
    expect(env.WORKSHOP_MEMORY_MIN_SIMILARITY).toBeLessThanOrEqual(minCorrectTop1);
  }, 120_000);
  it("keeps a different fault on the same model out of Seen before", async () => {
    const rows: string[] = [];
    let worst = 0;
    for (const [query, index] of SAME_MODEL_OTHER_FAULT) {
      const similarity = (await rank(query)).find((r) => r.index === index)!.similarity;
      worst = Math.max(worst, similarity);
      rows.push(`  ${similarity.toFixed(3)} → ${RECORDS[index]!.brand_model}  "${query}"`);
    }
    // Vitest shows this output when the test fails, which is when it is needed.
    console.log([`same model, other fault (worst ${worst.toFixed(3)}):`, ...rows].join("\n"));
    expect(worst).toBeLessThan(env.WORKSHOP_MEMORY_MIN_SIMILARITY);
  }, 120_000);
});
