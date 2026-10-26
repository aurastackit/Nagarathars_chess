import { test } from "node:test";
import assert from "node:assert/strict";
import { ASPECT, AUTO_FIT, MAX_ZOOM, autoFitArea, coverArea, type Box } from "./photo-crop";

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

/** The area is 4:5 and inside the photo (so the frame never shows empty edges). */
function assertInside(a: Box, img: { w: number; h: number }) {
  assert.ok(near(a.width / a.height, ASPECT), "4:5");
  assert.ok(a.x >= -1e-6 && a.y >= -1e-6, "not past the top/left");
  assert.ok(a.x + a.width <= img.w + 1e-6 && a.y + a.height <= img.h + 1e-6, "not past the edge");
}

test("cover area: the largest centred 4:5 part of the photo (zoom 1)", () => {
  const landscape = coverArea({ w: 1600, h: 900 });
  assert.deepEqual(landscape, { x: 440, y: 0, width: 720, height: 900 });
  const portrait = coverArea({ w: 1200, h: 1800 });
  assert.deepEqual(portrait, { x: 0, y: 150, width: 1200, height: 1500 });
});

test("auto-fit: face about 62% of the frame height, eyes 45% down, centred across", () => {
  const img = { w: 1200, h: 1600 };
  const face = { x: 450, y: 500, width: 300, height: 360, eyeY: 640 };
  const a = autoFitArea(img, face);
  assertInside(a, img);
  assert.ok(near(face.height / a.height, AUTO_FIT.faceHeight), "face height");
  assert.ok(near((face.eyeY - a.y) / a.height, AUTO_FIT.eyeLine), "eye line");
  assert.ok(near(a.x + a.width / 2, face.x + face.width / 2), "centred");

  // No eye line from the detector: estimated inside the face box (38% down).
  const estimated = autoFitArea(img, { x: 450, y: 500, width: 300, height: 360 });
  assert.ok(near((500 + 360 * 0.38 - estimated.y) / estimated.height, AUTO_FIT.eyeLine));
});

test("auto-fit stays inside the photo and the zoom range", () => {
  const img = { w: 1000, h: 1000 };
  // Face at the top-left corner: pushed against the edges, never past them.
  const corner = autoFitArea(img, { x: 0, y: 0, width: 200, height: 240 });
  assertInside(corner, img);
  assert.equal(corner.x, 0);
  assert.equal(corner.y, 0);
  // A close-up selfie (face bigger than 62% of the photo): just the cover area (zoom 1).
  const closeUp = autoFitArea(img, { x: 100, y: 50, width: 800, height: 900 });
  assert.equal(closeUp.height, coverArea(img).height);
  assertInside(closeUp, img);
  // A tiny face far away: zoom stops at the maximum.
  const tiny = autoFitArea(img, { x: 480, y: 480, width: 20, height: 24 });
  assert.ok(near(tiny.height, coverArea(img).height / MAX_ZOOM));
  assertInside(tiny, img);
});

test("auto-fit without a face: the centred cover area", () => {
  const img = { w: 1600, h: 900 };
  assert.deepEqual(autoFitArea(img, null), coverArea(img));
  assert.deepEqual(autoFitArea(img, { x: 0, y: 0, width: 0, height: 0 }), coverArea(img));
});
