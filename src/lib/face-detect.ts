import type { FaceBox } from "@/lib/photo-crop";

type FaceDetectorLike = {
  detect(image: CanvasImageSource): Promise<
    {
      boundingBox: DOMRectReadOnly;
      landmarks?: { type: string; locations: { x: number; y: number }[] }[];
    }[]
  >;
};
type FaceDetectorCtor = new (options: {
  fastMode: boolean;
  maxDetectedFaces: number;
}) => FaceDetectorLike;

/** Longest side the fallback detector looks at (it works on small images anyway). */
const DETECT_MAX_SIDE = 640;
const DETECT_TIMEOUT_MS = 10_000;

/** How looking for a face went once it's over. */
export type FaceSearchResult =
  | { status: "found"; face: FaceBox }
  // It looked and there's no face.
  | { status: "none" }
  // It couldn't look (no WebGL, the detector didn't load).
  | { status: "unavailable" };

/** As above, or still running after DETECT_TIMEOUT_MS: `later` settles when it's done. */
export type FaceSearch = FaceSearchResult | { status: "slow"; later: Promise<FaceSearchResult> };

/**
 * Finds the main face in a photo, in the photo's own pixels. Uses the browser's
 * FaceDetector where there is one (Chrome on Android and macOS); otherwise
 * BlazeFace (TensorFlow.js, WebGL), loaded on the photo step only, with its
 * model served from /models/blazeface. Never throws; past DETECT_TIMEOUT_MS it
 * answers "slow" and keeps going, so the result can still be used.
 */
export async function detectFace(image: HTMLImageElement): Promise<FaceSearch> {
  const native = await nativeDetect(image);
  if (native) return { status: "found", face: native };
  const run = blazeDetect(image);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<"slow">((resolve) => {
    timer = setTimeout(() => resolve("slow"), DETECT_TIMEOUT_MS);
  });
  const first = await Promise.race([run, slow]);
  clearTimeout(timer);
  return first === "slow" ? { status: "slow", later: run } : first;
}

let preloading = false;

/**
 * Starts fetching the fallback detector (script + model) when the browser is
 * idle, so it's usually ready before a photo is picked; kept for the rest of
 * the visit. Nothing to fetch where the browser has its own FaceDetector.
 */
export function preloadFaceDetector() {
  if (preloading || typeof window === "undefined") return;
  preloading = true;
  if ((window as unknown as { FaceDetector?: unknown }).FaceDetector) return;
  const start = () => {
    import("@/lib/face-detect-blazeface")
      .then((m) => m.warmUp())
      .catch(() => {
        // Not available right now (offline, no WebGL): tried again when a photo is cropped.
        preloading = false;
      });
  };
  const idle = (
    window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (idle) idle(start, { timeout: 4000 });
  else setTimeout(start, 1500);
}

async function nativeDetect(image: HTMLImageElement): Promise<FaceBox | null> {
  const Detector = (window as unknown as { FaceDetector?: FaceDetectorCtor }).FaceDetector;
  if (!Detector) return null;
  try {
    const [face] = await new Detector({ fastMode: true, maxDetectedFaces: 1 }).detect(image);
    if (!face) return null;
    const b = face.boundingBox;
    const eyes = (face.landmarks ?? []).filter((l) => l.type === "eye").flatMap((l) => l.locations);
    const eyeY = eyes.length ? eyes.reduce((sum, p) => sum + p.y, 0) / eyes.length : undefined;
    return { x: b.x, y: b.y, width: b.width, height: b.height, eyeY };
  } catch {
    return null;
  }
}

async function blazeDetect(image: HTMLImageElement): Promise<FaceSearchResult> {
  try {
    // A smaller copy: faster, and BlazeFace scales its input down anyway.
    const scale = Math.min(1, DETECT_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);

    const { findFace } = await import("@/lib/face-detect-blazeface");
    const face = await findFace(canvas);
    if (!face) return { status: "none" };
    return {
      status: "found",
      face: {
        x: face.x / scale,
        y: face.y / scale,
        width: face.width / scale,
        height: face.height / scale,
        eyeY: face.eyeY === undefined ? undefined : face.eyeY / scale,
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}
