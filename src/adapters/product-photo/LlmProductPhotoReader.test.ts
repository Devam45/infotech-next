import type { LanguageModel } from "ai";
import { describe, expect, it, vi } from "vitest";
import { LlmProductPhotoReader, type GenerateProductDraftFn } from "./LlmProductPhotoReader";

const model = {} as LanguageModel;
const photo = { data: new Uint8Array([1]), contentType: "image/jpeg" };
const categories = [{ slug: "laptops", name: "Laptops" }];

type Answer = Awaited<ReturnType<GenerateProductDraftFn>>["object"];
const answer = (over: Partial<Answer> = {}): Answer => ({
  is_product: true,
  seen_text: ["HP 15s"],
  name: " HP 15s Laptop ",
  brand: "HP",
  model: null,
  category: "laptops",
  specs: [
    { key: "RAM", value: "8 GB" },
    { key: "Storage", value: " " },
  ],
  description: "",
  ...over,
});
const reader = (object: Answer) => {
  const generate = vi.fn<GenerateProductDraftFn>().mockResolvedValue({ object });
  return { generate, reader: new LlmProductPhotoReader(model, generate) };
};

describe("LlmProductPhotoReader", () => {
  it("returns a tidy draft: unread fields are null and half-empty specs are dropped", async () => {
    const result = await reader(answer()).reader.read([photo], categories);
    expect(result).toEqual({
      status: "read",
      draft: {
        name: "HP 15s Laptop",
        brand: "HP",
        model: null,
        categorySlug: "laptops",
        specs: [{ key: "RAM", value: "8 GB" }],
        description: null,
      },
    });
  });

  it("drops a category the shop doesn't have", async () => {
    const result = await reader(answer({ category: "phones" })).reader.read([photo], categories);
    expect(result).toMatchObject({ draft: { categorySlug: null } });
  });

  it("says so when the photo shows no product", async () => {
    const result = await reader(answer({ is_product: false })).reader.read([photo], categories);
    expect(result).toEqual({ status: "no_product" });
  });

  it("sends every photo to the model but keeps them out of the traces", async () => {
    const { generate, reader: r } = reader(answer());
    await r.read([photo, photo], categories);
    const call = generate.mock.calls[0]![0];
    const parts = call.messages[0]!.content as Array<{ type: string }>;
    expect(parts.filter((p) => p.type === "file")).toHaveLength(2);
    expect(call.telemetry.recordInputs).toBe(false);
  });

  it("reports the model being down instead of throwing", async () => {
    const generate = vi.fn<GenerateProductDraftFn>().mockRejectedValue(new Error("429"));
    const result = await new LlmProductPhotoReader(model, generate).read([photo], categories);
    expect(result).toEqual({ status: "unavailable" });
  });
});
