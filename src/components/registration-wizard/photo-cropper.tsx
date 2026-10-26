"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, {
  getInitialCropFromCroppedAreaPixels,
  type Area,
  type MediaSize,
  type Point,
} from "react-easy-crop";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui";
import { OvalGuide } from "@/components/registration-wizard/oval-guide";
import { detectFace } from "@/lib/face-detect";
import {
  ASPECT,
  MAX_ZOOM,
  MIN_ZOOM,
  OUTPUT,
  autoFitArea,
  coverArea,
  type Size,
} from "@/lib/photo-crop";

/** The live preview of the result (4:5, like the saved photo). */
const PREVIEW = { w: 96, h: 120 };
/** How long the move to the auto-fit takes once the face is found. */
const FIT_ANIMATION_MS = 300;
/** What the hint says while there's no face to centre on. */
const FACE_HINTS = {
  finding: "Finding your face…",
  // Past the detector's time limit; a face it finds later is what Reset applies.
  slow: "Taking a little longer — adjust the photo by hand, or press Reset in a moment",
  // It looked and there's none.
  none: "We couldn't find a face — please adjust the photo.",
  // It couldn't look (no WebGL, the detector didn't load).
  unavailable: "Please fit your face in the oval by hand.",
} as const;

/**
 * Crop a passport photo (react-easy-crop does the gestures): drag to move,
 * pinch / mouse wheel / slider to zoom. The frame is the 4:5 crop itself and
 * the photo always covers it (slider from "just covers" to 3×), so there are
 * never empty edges. The photo shows at once, centred; the face is looked for
 * in the background (lib/face-detect) and, unless the player has already
 * moved it, the photo glides to the auto-fit (lib/photo-crop). Reset goes back
 * to the auto-fit. A live preview shows exactly what's saved: a 600 × 750 JPEG.
 */
export function PhotoCropper({
  file,
  onCancel,
  onConfirm,
}: {
  file: File;
  onCancel: () => void;
  onConfirm: (cropped: File) => void;
}) {
  const [source, setSource] = useState<{
    url: string;
    image: HTMLImageElement;
    size: Size;
  } | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [area, setArea] = useState<Area | null>(null);
  // The auto-fit, once the face is found (null until then, or when there's none).
  const [fit, setFit] = useState<Area | null>(null);
  const [mediaSize, setMediaSize] = useState<MediaSize | null>(null);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number } | null>(null);
  // Bumped by Reset: remounting the cropper puts it back at the auto-fit.
  const [resetKey, setResetKey] = useState(0);
  const [face, setFace] = useState<"finding" | "slow" | "found" | "none" | "unavailable">(
    "finding"
  );
  // The player moved the photo before the face was found: their position is kept.
  const [movedFirst, setMovedFirst] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const latestArea = useRef<Area | null>(null);
  // Where the photo is now (kept in step with crop/zoom) and whether the fit has run.
  const view = useRef({ crop: { x: 0, y: 0 }, zoom: MIN_ZOOM });
  const fitStarted = useRef(false);
  const moved = useRef(false);
  const frame = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const size = { w: img.naturalWidth, h: img.naturalHeight };
      setError(null);
      setSource({ url, image: img, size });
      void detectFace(img).then((search) => {
        if (cancelled) return;
        if (search.status !== "slow") {
          setFace(search.status);
          if (search.status === "found") setFit(autoFitArea(size, search.face));
          return;
        }
        // Past the time limit: the player is told to adjust by hand. A face found
        // later doesn't move the photo; it becomes what Reset applies.
        setFace("slow");
        void search.later.then((late) => {
          if (cancelled) return;
          setFace(late.status);
          if (late.status === "found") {
            moved.current = true;
            setMovedFirst(true);
            setFit(autoFitArea(size, late.face));
          }
        });
      });
    };
    img.onerror = () => {
      // A cancelled run (e.g. React's double effect in development) isn't a broken photo.
      if (!cancelled) setError("This image can't be opened. Please choose a JPG or PNG photo.");
    };
    img.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Glide to the auto-fit once the face, the photo and the frame are all known —
  // unless the player has already moved the photo.
  useEffect(() => {
    if (!fit || !mediaSize || !frameSize || fitStarted.current || moved.current) return;
    fitStarted.current = true;
    const target = getInitialCropFromCroppedAreaPixels(
      fit,
      mediaSize,
      0,
      frameSize,
      MIN_ZOOM,
      MAX_ZOOM
    );
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = { crop: { ...view.current.crop }, zoom: view.current.zoom };
    const start = performance.now();
    const step = (now: number) => {
      if (moved.current) return;
      const t = instant ? 1 : Math.min(1, (now - start) / FIT_ANIMATION_MS);
      const e = 1 - (1 - t) ** 3;
      const next = {
        crop: {
          x: from.crop.x + (target.crop.x - from.crop.x) * e,
          y: from.crop.y + (target.crop.y - from.crop.y) * e,
        },
        zoom: from.zoom + (target.zoom - from.zoom) * e,
      };
      view.current = next;
      setCrop(next.crop);
      setZoom(next.zoom);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [fit, mediaSize, frameSize]);

  function onCropChange(next: Point) {
    view.current = { ...view.current, crop: next };
    setCrop(next);
  }
  function onZoomChange(next: number) {
    view.current = { ...view.current, zoom: next };
    setZoom(next);
  }
  /** The player took over: an auto-fit that hasn't started yet won't move the photo. */
  function playerMoved() {
    if (!fitStarted.current && !moved.current) setMovedFirst(true);
    moved.current = true;
  }

  /** Back to the auto-fit (or centred, if the face is still being looked for — it glides there when found). */
  function reset() {
    cancelAnimationFrame(frame.current);
    moved.current = false;
    setMovedFirst(false);
    setResetKey((k) => k + 1);
  }

  function onAreaChange(_: Area, pixels: Area) {
    latestArea.current = pixels;
    setArea(pixels);
  }

  async function save() {
    const pixels = latestArea.current;
    if (!source || !pixels) return;
    setSaving(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT.w;
      canvas.height = OUTPUT.h;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT.w, OUTPUT.h);
      ctx.drawImage(
        source.image,
        pixels.x,
        pixels.y,
        pixels.width,
        pixels.height,
        0,
        0,
        OUTPUT.w,
        OUTPUT.h
      );
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("The photo couldn't be saved — please try another one.");
      onConfirm(new File([blob], "passport-photo.jpg", { type: "image/jpeg" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo couldn't be saved.");
      setSaving(false);
    }
  }

  const previewScale = area ? PREVIEW.w / area.width : 0;
  const hint = !source
    ? ""
    : face === "found"
      ? movedFirst
        ? "Face found — press Reset to centre it."
        : "We centred your face — adjust if needed."
      : FACE_HINTS[face];

  return (
    <Modal title="Crop your passport photo" onClose={onCancel} wide>
      <p className="text-sm text-foreground/75">
        Drag to move, pinch or use the slider to zoom. Fit your face in the oval, eyes about halfway
        down.
      </p>
      <p lang="ta" className="mt-1 text-xs text-foreground/60">
        முகம் நீள்வட்டத்தின் நடுவில் தெளிவாகத் தெரியும்படி படத்தை நகர்த்திப் பெரிதாக்கவும்.
      </p>
      <p
        className={`mt-2 min-h-4 text-xs font-medium ${face === "found" ? "text-green-800" : face === "finding" ? "text-foreground/60" : "text-gold-ink"}`}
        role="status"
        aria-live="polite"
      >
        {hint}
      </p>

      {/* The frame is the crop: 4:5, always covered by the photo. */}
      <div
        className="relative mx-auto mt-3 aspect-[4/5] w-full max-w-[300px] touch-none overflow-hidden rounded-md bg-charcoal"
        data-testid="crop-frame"
      >
        {source ? (
          <>
            <Cropper
              key={resetKey}
              image={source.url}
              crop={crop}
              zoom={zoom}
              aspect={ASPECT}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              objectFit="cover"
              showGrid={false}
              initialCroppedAreaPixels={fit ?? coverArea(source.size)}
              onCropChange={onCropChange}
              onZoomChange={onZoomChange}
              onCropAreaChange={onAreaChange}
              onMediaLoaded={setMediaSize}
              onCropSizeChange={setFrameSize}
              onInteractionStart={playerMoved}
              mediaProps={{ alt: "Your photo" }}
              cropperProps={{
                "aria-label":
                  "Photo position: drag to move, pinch or scroll to zoom, or use the arrow keys",
              }}
              style={{ cropAreaStyle: { border: "2px solid #fff", color: "transparent" } }}
            />
            <OvalGuide />
          </>
        ) : (
          !error && (
            <p className="absolute inset-0 flex items-center justify-center text-xs text-white/70">
              Opening the photo…
            </p>
          )
        )}
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div
          className="relative flex-none overflow-hidden rounded border border-border bg-background"
          style={{ width: PREVIEW.w, height: PREVIEW.h }}
          aria-hidden="true"
        >
          {source && area && (
            // eslint-disable-next-line @next/next/no-img-element -- a local file being cropped, not a site image
            <img
              src={source.url}
              alt=""
              className="absolute left-0 top-0 max-w-none origin-top-left"
              style={{
                width: source.size.w * previewScale,
                height: source.size.h * previewScale,
                transform: `translate(${-area.x * previewScale}px, ${-area.y * previewScale}px)`,
              }}
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-foreground/60">Preview — what will be uploaded</p>
          <label className="mt-2 flex items-center gap-3 text-sm">
            <span className="text-foreground/70">Zoom</span>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => {
                playerMoved();
                onZoomChange(Number(e.target.value));
              }}
              disabled={!source}
              className="h-11 min-w-0 flex-1 accent-[var(--charcoal)]"
            />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 grid gap-2 sm:grid-cols-3">
        <Button type="button" onClick={save} disabled={!area || saving} className="sm:order-last">
          {saving ? "Saving…" : "Use photo"}
        </Button>
        <Button type="button" variant="outline" onClick={reset} disabled={!source || saving}>
          Reset
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Choose another
        </Button>
      </div>
    </Modal>
  );
}
