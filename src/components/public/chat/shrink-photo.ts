/**
 * A photo from the visitor's phone, redrawn: small enough to send, turned the
 * right way up, and without what the camera wrote into the file (the place it
 * was taken, for one). Throws when the browser can't open it as a picture.
 */

/** Large enough to read an error text on a photographed screen. */
const SENT = 1280;
const SHOWN = 360;

export async function shrinkPhoto(photo: Blob): Promise<{ file: Blob; small: string }> {
  const picture = await createImageBitmap(photo);
  const draw = (longest: number) => {
    const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  const file = await new Promise<Blob>((done, fail) =>
    draw(SENT).toBlob(
      (blob) => (blob ? done(blob) : fail(new Error("no picture"))),
      "image/jpeg",
      0.85,
    ),
  );
  const small = draw(SHOWN).toDataURL("image/jpeg", 0.7);
  picture.close();
  return { file, small };
}
