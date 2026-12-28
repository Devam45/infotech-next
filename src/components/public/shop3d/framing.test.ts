import { describe, expect, it } from "vitest";
import * as T from "three";
import { fitLens } from "./framing";
import type { Vec3 } from "./kit";

const EYE: Vec3 = [4, 2, 17];
const LOOK: Vec3 = [-1, 4, 0];
const SIGN: Vec3[] = [
  [-4.8, 6, 0.4],
  [4.8, 6, 0.4],
  [-4.8, 9, 0.4],
  [4.8, 9, 0.4],
  [0, 0, 2],
];

/** Where the points really land on a screen of w by h with that lens. */
function land(w: number, h: number, lens: ReturnType<typeof fitLens>) {
  const camera = new T.PerspectiveCamera(lens.fov, w / h, 0.1, 100);
  camera.setViewOffset(w, h, -lens.x, -lens.y, w, h);
  camera.position.set(...EYE);
  camera.lookAt(...LOOK);
  camera.updateMatrixWorld();
  return SIGN.map((p) => {
    const v = new T.Vector3(...p).project(camera);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] as const;
  });
}

describe("fitLens", () => {
  it.each([
    [1920, 1016],
    [1366, 586],
    [844, 326],
    [1024, 704],
    [390, 780],
    [768, 960],
  ])("keeps every point inside the box on %i by %i, touching it on one side", (w, h) => {
    const box = { left: 0.3 * w, right: 0.98 * w, top: 0.05 * h, bottom: 0.95 * h };
    const at = land(w, h, fitLens(EYE, LOOK, SIGN, [w, h], box, [1, 0]));
    const xs = at.map(([x]) => x);
    const ys = at.map(([, y]) => y);
    expect(Math.min(...xs)).toBeGreaterThan(box.left - 0.5);
    expect(Math.max(...xs)).toBeCloseTo(box.right, 0);
    expect(Math.min(...ys)).toBeCloseTo(box.top, 0);
    expect(Math.max(...ys)).toBeLessThan(box.bottom + 0.5);
    const room = Math.min(Math.min(...xs) - box.left, box.bottom - Math.max(...ys));
    expect(room).toBeCloseTo(0, 0);
  });
});
