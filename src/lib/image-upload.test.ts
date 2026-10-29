import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, readImageUpload, sniffImageType } from "./image-upload";

const bytes = (...parts: Array<string | number[]>) =>
  new Uint8Array(
    parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)),
  );

describe("sniffImageType", () => {
  it("recognises the four image formats by their first bytes", () => {
    expect(sniffImageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(bytes("\x89PNG\r\n\x1a\n", [0]))).toBe("image/png");
    expect(sniffImageType(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe("image/webp");
    expect(sniffImageType(bytes("GIF89a", [1, 0]))).toBe("image/gif");
  });

  it("rejects HTML, SVG and empty files whatever they claim to be", () => {
    expect(sniffImageType(bytes("<html><script>alert(1)</script>"))).toBeNull();
    expect(sniffImageType(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("readImageUpload", () => {
  it("stores the detected type, not the declared one", async () => {
    const file = new File([bytes([0xff, 0xd8, 0xff, 0xdb])], "x.png", { type: "image/png" });
    expect(await readImageUpload(file)).toMatchObject({ contentType: "image/jpeg" });
  });

  it("refuses a non-image dressed up as one", async () => {
    const file = new File(["<script>alert(1)</script>"], "x.jpg", { type: "image/jpeg" });
    expect(await readImageUpload(file)).toMatchObject({ status: 400 });
  });

  it("refuses files over the size cap before reading them", async () => {
    const file = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "big.jpg", { type: "image/jpeg" });
    expect(await readImageUpload(file)).toMatchObject({ status: 413 });
  });
});
