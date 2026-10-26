import { PASSPORT_OVAL } from "@/lib/photo-crop";

/**
 * The face oval over a 4:5 passport frame (camera view and cropper alike):
 * 60% of the width, 70% of the height, a little above the middle. Fills its
 * positioned parent; decorative.
 */
export function OvalGuide() {
  const { cx, cy, rx, ry } = PASSPORT_OVAL;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 4 5"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <ellipse
        cx={4 * cx}
        cy={5 * cy}
        rx={4 * rx}
        ry={5 * ry}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="6 5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
