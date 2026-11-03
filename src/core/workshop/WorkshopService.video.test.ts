import { describe, expect, it } from "vitest";
import type { LanguageModel } from "ai";
import type { Evidence } from "@/ports/IWorkshop";
import type { VideoMoment } from "./schemas";
import { InMemoryJobs, buildTestService, denyAll, scriptedGenerateObject } from "./test-fakes";

const video = (durationSec: number | null): Evidence => ({
  id: "V1",
  kind: "video",
  title: "HP 15s DC jack replacement",
  url: "https://www.youtube.com/watch?v=a1",
  recordId: null,
  text: "HP 15s DC jack replacement (Fix It Bench)",
  videoId: "a1",
  durationSec,
});

async function setup(
  opts: {
    moment?: VideoMoment;
    durationSec?: number | null;
    overrides?: Parameters<typeof buildTestService>[0];
    failing?: boolean;
  } = {},
) {
  const scripted = scriptedGenerateObject({
    video: [opts.moment ?? { found: true, seconds: 365, summary: "Replaces the DC-in cable" }],
  });
  const jobs = new InMemoryJobs();
  const generate = opts.failing
    ? ((async () => {
        throw new Error("model overloaded");
      }) as unknown as typeof scripted.fn)
    : scripted.fn;
  const built = buildTestService({
    jobs,
    videoModel: {} as LanguageModel,
    generateObject: generate,
    ...opts.overrides,
  });
  const job = await jobs.create({
    ticket_id: null,
    device_type: "laptop",
    brand_model: "HP 15s-fq5111TU",
    symptom: "Dead, no charging light",
  });
  await jobs.update(job.id, {
    evidence: [video(opts.durationSec === undefined ? 872 : opts.durationSec)],
  });
  await jobs.saveSuggestions(job.id, 1, [
    { rank: 1, cause: "DC-in cable", check_step: "Meter 19 V", warning: null, sources: [] },
  ]);
  return { ...built, scripted, job };
}

describe("WorkshopService.findVideoMoment", () => {
  it("refuses a video that is not in the job's evidence, without calling the model", async () => {
    const t = await setup();

    expect(await t.service.findVideoMoment(t.job.id, "zz9")).toEqual({ status: "unknown_video" });
    expect(t.scripted.calls).toHaveLength(0);
  });

  it("refuses a video longer than the limit", async () => {
    const t = await setup({ durationSec: 3600 });

    expect(await t.service.findVideoMoment(t.job.id, "a1")).toEqual({ status: "too_long" });
    expect(t.scripted.calls).toHaveLength(0);
  });

  it("returns a link that opens at the moment", async () => {
    const t = await setup();

    const moment = await t.service.findVideoMoment(t.job.id, "a1");

    expect(moment).toEqual({
      status: "found",
      seconds: 365,
      summary: "Replaces the DC-in cable",
      url: "https://www.youtube.com/watch?v=a1&t=365s",
    });
    const sent = JSON.stringify(t.scripted.calls[0]?.messages);
    expect(sent).toContain("https://www.youtube.com/watch?v=a1");
    expect(sent).toContain("HP 15s-fq5111TU");
    expect(sent).toContain("DC-in cable");
  });

  it("reports unavailable when the daily budget is spent", async () => {
    const t = await setup({
      overrides: {
        budgets: {
          web: denyAll,
          videoSearch: denyAll,
          videoMoment: denyAll,
        },
      },
    });

    expect(await t.service.findVideoMoment(t.job.id, "a1")).toEqual({ status: "unavailable" });
    expect(t.scripted.calls).toHaveLength(0);
  });

  it("reports unavailable without a video model or when the model fails", async () => {
    const noModel = await setup({ overrides: { videoModel: null } });
    const failing = await setup({ failing: true });

    expect(await noModel.service.findVideoMoment(noModel.job.id, "a1")).toEqual({
      status: "unavailable",
    });
    expect(await failing.service.findVideoMoment(failing.job.id, "a1")).toEqual({
      status: "unavailable",
    });
  });

  it("treats a moment past the video's end as not found", async () => {
    const t = await setup({ moment: { found: true, seconds: 900, summary: "?" } });

    expect(await t.service.findVideoMoment(t.job.id, "a1")).toEqual({ status: "not_found" });
  });

  it("passes on the model saying the video doesn't show the fix", async () => {
    const t = await setup({ moment: { found: false, seconds: null, summary: null } });

    expect(await t.service.findVideoMoment(t.job.id, "a1")).toEqual({ status: "not_found" });
  });
});
