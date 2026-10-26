"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui";
import { OvalGuide } from "@/components/registration-wizard/oval-guide";

type Status = "starting" | "ready" | "captured" | "error";

/** Turns the camera off (every track), e.g. when the dialog closes. */
function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

/** What to tell the player when the camera can't start; they can always upload instead. */
function cameraProblem(err: unknown) {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access was blocked. You can allow it in your browser's settings, or upload a photo instead.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "We couldn't find a camera on this device. Please upload a photo instead.";
  }
  if (name === "NotReadableError") {
    return "The camera is being used by another app. Close it and try again, or upload a photo instead.";
  }
  return "The camera couldn't start. Please upload a photo instead.";
}

/**
 * Take the passport photo with the device camera (front camera first). A 4:5
 * live view with the face oval, mirrored like a selfie; the captured still is
 * NOT mirrored, and goes on to the same cropper as an upload. Every camera
 * track stops when this closes (capture, cancel, Esc or leaving the step).
 * Without a camera or permission it says so and offers "Upload a photo".
 */
export function CameraCapture({
  onCapture,
  onCancel,
  onUseUpload,
}: {
  onCapture: (photo: File) => void;
  onCancel: () => void;
  /** Close and open the file picker instead (called straight from the button press). */
  onUseUpload: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [cameras, setCameras] = useState<string[]>([]);
  const [mirrored, setMirrored] = useState(true);
  const [status, setStatus] = useState<Status>("starting");
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      setStatus("starting");
      setProblem(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setProblem("This browser can't use the camera here. Please upload a photo instead.");
        setStatus("error");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }),
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stopTracks(streamRef.current);
        streamRef.current = stream;
        const settings = stream.getVideoTracks()[0]?.getSettings();
        // Selfie view for the front camera (and laptop webcams); the back camera isn't mirrored.
        setMirrored(settings?.facingMode !== "environment");
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setStatus("ready");
        // Labels and device ids are only listed once the camera is allowed.
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setCameras(devices.filter((d) => d.kind === "videoinput").map((d) => d.deviceId));
        }
      } catch (err) {
        if (cancelled) return;
        setProblem(cameraProblem(err));
        setStatus("error");
      }
    }
    void start();
    return () => {
      cancelled = true;
      stopTracks(streamRef.current);
      streamRef.current = null;
    };
  }, [deviceId]);

  function switchCamera() {
    const current = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId;
    const next = cameras[(cameras.indexOf(current ?? "") + 1) % cameras.length];
    if (next) setDeviceId(next);
  }

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    // The raw frame, as the camera sees it: not mirrored.
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    stopTracks(streamRef.current);
    streamRef.current = null;
    setStatus("captured");
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(new File([blob], "camera-photo.jpg", { type: "image/jpeg" }));
        else {
          setProblem("The photo couldn't be taken. Please try again or upload a photo.");
          setStatus("error");
        }
      },
      "image/jpeg",
      0.92
    );
  }

  const live =
    status === "starting"
      ? "Starting the camera…"
      : status === "ready"
        ? "Camera ready"
        : status === "captured"
          ? "Photo captured"
          : "";

  return (
    <Modal title="Take your passport photo" onClose={onCancel} wide>
      <p className="text-sm text-foreground/75">Face the camera, plain background, good light.</p>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>

      {problem ? (
        <div className="mt-4 rounded-md border border-border bg-background p-4">
          <p role="alert" className="text-sm text-foreground">
            {problem}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button type="button" onClick={onUseUpload}>
              Upload a photo
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative mx-auto mt-4 aspect-[4/5] w-full max-w-[300px] overflow-hidden rounded-md bg-charcoal">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Live camera view"
              className="absolute inset-0 h-full w-full object-cover"
              style={mirrored ? { transform: "scaleX(-1)" } : undefined}
            />
            <OvalGuide />
            {status === "starting" && (
              <p className="absolute inset-0 flex items-center justify-center text-xs text-white/80">
                Starting the camera…
              </p>
            )}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <Button
              type="button"
              onClick={capture}
              disabled={status !== "ready"}
              className="sm:order-last"
            >
              Capture
            </Button>
            {cameras.length > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={switchCamera}
                disabled={status !== "ready"}
              >
                Switch camera
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
