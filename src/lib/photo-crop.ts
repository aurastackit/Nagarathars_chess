/**
 * Geometry for the passport-photo crop: a 4:5 frame over the photo, which
 * always covers the frame (zoom 1 = the largest 4:5 part of the photo) and can
 * be zoomed in up to MAX_ZOOM. Areas are in the photo's own pixels, as the
 * cropper (react-easy-crop) and the saved canvas use them. Pure, so it's
 * unit-tested.
 */

export type Size = { w: number; h: number };
export type Box = { x: number; y: number; width: number; height: number };
/** A detected face; `eyeY` is the eye line when the detector reports the eyes. */
export type FaceBox = Box & { eyeY?: number };

/** The saved photo (px): 4:5, like a passport photo. */
export const OUTPUT: Size = { w: 600, h: 750 };
export const ASPECT = OUTPUT.w / OUTPUT.h;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

/** Auto-fit targets, as fractions of the frame: the face's height and where the eyes sit. */
export const AUTO_FIT = { faceHeight: 0.62, eyeLine: 0.45 };
/** Where the eyes are in a face box when the detector doesn't say (from the top of the box). */
const EYES_IN_FACE_BOX = 0.38;

/** The face oval drawn over the frame (fractions of it): a real passport layout. */
export const PASSPORT_OVAL = { cx: 0.5, cy: 0.45, rx: 0.3, ry: 0.35 };

/** The largest 4:5 area of the photo, centred: what the frame shows at zoom 1. */
export function coverArea(img: Size): Box {
  const height = Math.min(img.h, img.w / ASPECT);
  const width = height * ASPECT;
  return { x: (img.w - width) / 2, y: (img.h - height) / 2, width, height };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * The crop for a photo: with a face, zoomed so the face is about 62% of the
 * frame's height, the eyes 45% down and the face centred across; without one,
 * the whole cover area. Always a 4:5 area inside the photo (no empty edges)
 * and within the zoom range.
 */
export function autoFitArea(img: Size, face?: FaceBox | null): Box {
  const cover = coverArea(img);
  if (!face || face.width <= 0 || face.height <= 0) return cover;

  const height = clamp(face.height / AUTO_FIT.faceHeight, cover.height / MAX_ZOOM, cover.height);
  const width = height * ASPECT;
  const eyeY = face.eyeY ?? face.y + face.height * EYES_IN_FACE_BOX;
  const centreX = face.x + face.width / 2;
  return {
    x: clamp(centreX - width / 2, 0, img.w - width),
    y: clamp(eyeY - height * AUTO_FIT.eyeLine, 0, img.h - height),
    width,
    height,
  };
}
