import type { ReactNode } from "react";

/**
 * Wraps heading text with a gold underline that ScrollMotion draws
 * left-to-right once, the first time it scrolls into view. Server HTML shows
 * the underline fully drawn (also the reduced-motion / no-JS state). Styles
 * are in globals.css.
 *
 * `multiline`, for a heading that wraps on small screens: the underline sits
 * under the last line's text, as long as that line, instead of spanning the
 * full width of the wrapped block. The wrapper is inline, so the absolutely
 * placed line's containing block runs from the first line's start to the last
 * line's end. Give the heading `text-wrap: balance` so the lines are of
 * similar length, and leave ~8px below it for the line. One line looks the
 * same as the default.
 */
export function DrawUnderline({
  children,
  multiline = false,
}: {
  children: ReactNode;
  multiline?: boolean;
}) {
  return (
    <span data-draw-underline className={multiline ? "relative" : "relative inline-block pb-2"}>
      {children}
      <span
        aria-hidden="true"
        className={`draw-line absolute left-0 h-[3px] w-full origin-left rounded-full bg-gold ${multiline ? "-bottom-1.5" : "bottom-0"}`}
      />
    </span>
  );
}
