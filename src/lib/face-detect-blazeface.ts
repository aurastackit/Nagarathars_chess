// The fallback face detector (see face-detect.ts). Its own module so TensorFlow.js
// is a separate chunk, loaded only when a passport photo is cropped.
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-webgl";
import { load, type BlazeFaceModel } from "@tensorflow-models/blazeface";
import type { FaceBox } from "@/lib/photo-crop";

/** Served from public/models/blazeface (the site's CSP only allows its own origin). */
const MODEL_URL = "/models/blazeface/model.json";

let model: Promise<BlazeFaceModel> | null = null;

function getModel() {
  model ??= tf
    .setBackend("webgl")
    .then(() => tf.ready())
    .then(() => load({ modelUrl: MODEL_URL, maxFaces: 1 }));
  // A failed load (no WebGL, offline) may be retried with the next photo.
  model.catch(() => {
    model = null;
  });
  return model;
}

/**
 * Gets the detector fully ready ahead of the first photo (see preloadFaceDetector):
 * loads the backend and the model, then runs it once on a blank image, because
 * the first run also compiles its WebGL programs — the slowest part.
 */
export async function warmUp() {
  const blank = document.createElement("canvas");
  blank.width = 128;
  blank.height = 128;
  await (await getModel()).estimateFaces(blank, false);
}

/** The most likely face in the canvas (canvas pixels), with the eye line, or null. */
export async function findFace(canvas: HTMLCanvasElement): Promise<FaceBox | null> {
  const faces = await (await getModel()).estimateFaces(canvas, false);
  const face = faces[0];
  if (!face) return null;
  const [x1, y1] = face.topLeft as [number, number];
  const [x2, y2] = face.bottomRight as [number, number];
  // Landmarks: right eye, left eye, nose, mouth, right ear, left ear.
  const landmarks = face.landmarks as [number, number][] | undefined;
  const eyeY = landmarks?.length ? (landmarks[0][1] + landmarks[1][1]) / 2 : undefined;
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1, eyeY };
}
