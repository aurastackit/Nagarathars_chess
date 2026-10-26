"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui";
import { OvalGuide } from "@/components/registration-wizard/oval-guide";
import { detectFace } from "@/lib/face-detect";
import { ASPECT, MAX_ZOOM, MIN_ZOOM, OUTPUT, autoFitArea, type Size } from "@/lib/photo-crop";

/** The live preview of the result (4:5, like the saved photo). */
const PREVIEW = { w: 96, h: 120 };

/**
 * Crop a passport photo (react-easy-crop does the gestures): drag to move,
 * pinch / mouse wheel / slider to zoom. The frame is the 4:5 crop itself and
 * the photo always covers it (slider from "just covers" to 3×), so there are
 * never empty edges. It opens auto-fitted to the face (lib/face-detect,
 * lib/photo-crop); Reset goes back there. A live preview shows exactly what's
 * saved: a 600 × 750 JPEG.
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
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [area, setArea] = useState<Area | null>(null);
  // Bumped by Reset: remounting the cropper puts it back at the auto-fit.
  const [resetKey, setResetKey] = useState(0);
  const [face, setFace] = useState<"finding" | "found" | "none">("finding");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const latestArea = useRef<Area | null>(null);

  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const size = { w: img.naturalWidth, h: img.naturalHeight };
      const found = await detectFace(img);
      if (cancelled) return;
      setFace(found ? "found" : "none");
      setSource({ url, image: img, size, start: autoFitArea(size, found) });
    };
    img.onerror = () => setError("This image can't be opened. Please choose a JPG or PNG photo.");
    img.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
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
      <p
        className={`mt-2 min-h-4 text-xs font-medium ${face === "none" ? "text-gold-ink" : "text-green-800"}`}
        role="status"
      >
        {!source && !error
          ? "Finding your face…"
          : face === "found"
            ? "We centred your face — adjust if needed."
            : face === "none"
              ? "We couldn't find a face — please adjust the photo."
              : ""}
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
              initialCroppedAreaPixels={source.start}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropAreaChange={onAreaChange}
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
