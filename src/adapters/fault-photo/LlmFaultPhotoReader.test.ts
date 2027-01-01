import type { LanguageModel } from "ai";
import { describe, expect, it, vi } from "vitest";
import { LlmFaultPhotoReader, type GenerateFaultFn } from "./LlmFaultPhotoReader";

const model = {} as LanguageModel;
const photo = { data: new Uint8Array([1]), contentType: "image/jpeg" };

type Answer = Awaited<ReturnType<GenerateFaultFn>>["object"];
const answer = (over: Partial<Answer> = {}): Answer => ({
  is_machine: true,
  seen: " The screen has a crack from the lower left corner. ",
  model: "HP Pavilion 14",
  repair: "laptop-0",
  ...over,
});
const reader = (object: Answer) => {
  const generate = vi.fn<GenerateFaultFn>().mockResolvedValue({ object });
  return { generate, reader: new LlmFaultPhotoReader(model, generate) };
};

describe("LlmFaultPhotoReader", () => {
  it("says what is seen and which of the shop's repairs it is", async () => {
    expect(await reader(answer()).reader.read(photo, "en")).toEqual({
      status: "read",
      finding: {
        seen: "The screen has a crack from the lower left corner.",
        model: "HP Pavilion 14",
        repair: { device: "laptop", job: 0 },
      },
    });
  });

  it("names no repair when none fits, and no model it could not read", async () => {
    const result = await reader(answer({ repair: "none", model: " " })).reader.read(photo, "en");
    expect(result).toMatchObject({ finding: { repair: null, model: null } });
  });

  it("says so when there is no machine in the photo, or nothing to say about it", async () => {
    const none = { status: "not_machine" };
    expect(await reader(answer({ is_machine: false })).reader.read(photo, "en")).toEqual(none);
    expect(await reader(answer({ seen: "" })).reader.read(photo, "en")).toEqual(none);
  });

  it("asks for the customer's language and keeps the photo out of the traces", async () => {
    const { generate, reader: r } = reader(answer());
    await r.read(photo, "mr");
    const call = generate.mock.calls[0]![0];
    expect(call.system).toContain("Marathi");
    expect(call.system).toContain("laptop-3: Laptop repair, Overheating");
    expect(call.telemetry.recordInputs).toBe(false);
  });

  it("reports the model being down instead of throwing", async () => {
    const generate = vi.fn<GenerateFaultFn>().mockRejectedValue(new Error("429"));
    const result = await new LlmFaultPhotoReader(model, generate).read(photo, "en");
    expect(result).toEqual({ status: "unavailable" });
  });
});
