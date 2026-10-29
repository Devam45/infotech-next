/**
 * Admin image uploads: the browser's declared MIME type is only a claim, so
 * the type is read from the file's first bytes, and the size is capped.
 * The admin compresses to ~0.5 MB before upload; Vercel refuses bodies over
 * 4.5 MB anyway.
 */

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const ascii = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.subarray(from, to));

/** The image type the bytes really are (JPEG, PNG, WebP, GIF), or null. */
export function sniffImageType(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (ascii(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp";
  if (["GIF87a", "GIF89a"].includes(ascii(bytes, 0, 6))) return "image/gif";
  return null;
}

/** Reads an uploaded file and returns its bytes and real type, or why it was refused. */
export async function readImageUpload(
  file: File,
): Promise<{ data: Buffer; contentType: string } | { error: string; status: 400 | 413 }> {
  if (file.size > MAX_IMAGE_BYTES) return { error: "Image is larger than 4 MB", status: 413 };
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImageType(data);
  if (!contentType) return { error: "Unsupported file — use JPEG, PNG, WebP or GIF", status: 400 };
  return { data, contentType };
}
