"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui";
import {
  FACE_GUIDE,
  MAX_ZOOM,
  MIN_ZOOM,
  OUTPUT,
  centreOnFace,
  initialPlacement,
  sourceRect,
  type Size,
} from "@/lib/photo-crop";

type FaceDetectorLike = {
  detect(image: HTMLImageElement): Promise<{ boundingBox: DOMRectReadOnly }[]>;
};
type FaceDetectorCtor = new (options: {
  fastMode: boolean;
  maxDetectedFaces: number;
}) => FaceDetectorLike;

/** Passport shape: the frame and the saved photo are both 4:5. */
const ASPECT = OUTPUT.w / OUTPUT.h;
/** The live preview of the result. */
const PREVIEW = { w: 96, h: 120 };

/**
 * Crop a passport photo (react-easy-crop does the gestures): drag to move,
 * pinch / mouse wheel / slider to zoom, inside a fixed 4:5 frame with an oval
 * for the face. The photo always covers the frame, so there are no empty
 * edges. Where the browser can find faces (Chrome on Android and macOS) it
 * starts centred on the face. A live preview shows the result; saves a
 * 600 × 750 JPEG.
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
    start: Area;
  } | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [frame, setFrame] = useState<Size | null>(null);
  // Bumped by Reset: remounting the cropper puts it back at the starting position.
  const [resetKey, setResetKey] = useState(0);
  const [faceFound, setFaceFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const latestArea = useRef<Area | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const natural = { w: img.naturalWidth, h: img.naturalHeight };
      let placement = initialPlacement(natural);
      const Detector = (window as unknown as { FaceDetector?: FaceDetectorCtor }).FaceDetector;
      if (Detector) {
        try {
          const [face] = await new Detector({ fastMode: true, maxDetectedFaces: 1 }).detect(img);
          if (face) {
            const b = face.boundingBox;
            placement = centreOnFace({ x: b.x, y: b.y, width: b.width, height: b.height }, natural);
            setFaceFound(true);
          }
        } catch {
          // No face detection here: the player places it by hand.
        }
      }
      const { sx, sy, sw, sh } = sourceRect(placement.center, natural, placement.zoom);
      setSource({ url, image: img, size: natural, start: { x: sx, y: sy, width: sw, height: sh } });
    };
    img.onerror = () => setError("This image can't be opened. Please choose a JPG or PNG photo.");
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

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

  return (
    <Modal title="Crop your passport photo" onClose={onCancel} wide>
      <p className="text-sm text-foreground/75">
        Drag to move, pinch or use the slider to zoom. Fit your face in the oval, eyes about halfway
        down.
      </p>
      <p lang="ta" className="mt-1 text-xs text-foreground/60">
        முகம் நீள்வட்டத்தின் நடுவில் தெளிவாகத் தெரியும்படி படத்தை நகர்த்திப் பெரிதாக்கவும்.
      </p>
      {faceFound && (
        <p className="mt-2 text-xs font-medium text-green-800" role="status">
          We found your face and centred it — adjust if needed.
        </p>
      )}

      <div
        className="relative mt-4 h-80 w-full touch-none overflow-hidden rounded-md bg-charcoal"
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
              initialCroppedAreaPixels={source.start}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropAreaChange={onAreaChange}
              onCropSizeChange={(s) => setFrame({ w: s.width, h: s.height })}
              mediaProps={{ alt: "Your photo" }}
              cropperProps={{
                "aria-label":
                  "Photo position: drag to move, pinch or scroll to zoom, or use the arrow keys",
              }}
              style={{
                cropAreaStyle: {
                  border: "2px solid #fff",
                  color: "rgba(23, 20, 15, 0.6)",
                },
              }}
            />
            {frame && (
              // The face oval, drawn over the crop frame (which the cropper keeps centred).
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                width={frame.w}
                height={frame.h}
              >
                <ellipse
                  cx={frame.w * FACE_GUIDE.cx}
                  cy={frame.h * FACE_GUIDE.cy}
                  rx={frame.w * FACE_GUIDE.rx}
                  ry={frame.h * FACE_GUIDE.ry}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
              </svg>
            )}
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
          <p className="text-xs font-medium text-foreground/60">Preview</p>
          <label className="mt-2 flex items-center gap-3 text-sm">
            <span className="text-foreground/70">Zoom</span>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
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
        <Button
          type="button"
          variant="outline"
          onClick={() => setResetKey((k) => k + 1)}
          disabled={!source || saving}
        >
          Reset
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Choose another
        </Button>
      </div>
    </Modal>
  );
}
