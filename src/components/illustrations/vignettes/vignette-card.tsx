import type { ReactNode } from "react";

/**
 * The home page's illustrated card (Why Chess): vignette panel, a gold number,
 * title, a thin divider and the description. Plain server HTML — ScrollMotion
 * (one client component per page) plays the vignette once when it scrolls into
 * view and replays it on hover or focus. Server HTML shows each vignette's
 * finished scene, which is also what prefers-reduced-motion and no-JS visitors
 * keep.
 *
 * Put them in a `md:grid-cols-2` grid: from md each card spans three shared
 * rows (subgrid), so cards in a row are equal height with their dividers lined
 * up. The panel is 3:2 on phones and 208px tall from md, where the 3:2 scene
 * is scaled to fit and centred (never stretched or cropped).
 */
export function VignetteCard({
  kicker,
  title,
  body,
  vignette,
}: {
  kicker: string;
  title: string;
  body: string;
  vignette: ReactNode;
}) {
  return (
    <article
      data-vignette-card
      className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm md:row-span-3 md:grid md:grid-rows-subgrid md:gap-y-0"
    >
      <div className="vignette-panel aspect-[3/2] w-full border-b border-border md:aspect-auto md:h-52">
        {vignette}
      </div>
      <div className="px-5 pt-5 lg:px-7 lg:pt-7">
        <p className="text-sm font-bold tabular-nums tracking-wider text-gold-ink">{kicker}</p>
        <h3 className="h3 mt-1 text-foreground">{title}</h3>
      </div>
      <div className="px-5 pb-5 lg:px-7 lg:pb-7">
        {/* Same divider as StepCard. */}
        <div aria-hidden="true" className="my-4 h-px bg-gold/30" />
        <p className="text-[15px] leading-[1.6] text-muted">{body}</p>
      </div>
    </article>
  );
}

/**
 * The Getting Started step card: VignetteCard's panel, kicker and title, then
 * a short line, a thin divider and the full description. Same motion as
 * VignetteCard (data-vignette-card).
 *
 * Put three in a `lg:grid-cols-3 lg:gap-y-0` grid: from lg each card spans
 * four shared rows (subgrid), so titles, short lines and dividers line up
 * across the row however long each text is, and the cards are equal height.
 * Below lg the cards stack as plain columns.
 */
export function StepCard({
  kicker,
  title,
  lead,
  body,
  vignette,
}: {
  kicker: string;
  title: string;
  lead: string;
  body: string;
  vignette: ReactNode;
}) {
  return (
    <article
      data-vignette-card
      className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-y-0"
    >
      <div className="vignette-panel aspect-[3/2] w-full border-b border-border">{vignette}</div>
      <div className="px-5 pt-5 md:px-6 md:pt-6">
        <p className="text-sm font-bold tabular-nums tracking-wider text-gold-ink">{kicker}</p>
        <h3 className="h3 mt-1 text-foreground">{title}</h3>
      </div>
      <p className="mt-2 px-5 text-base font-semibold text-charcoal md:px-6">{lead}</p>
      <div className="px-5 pb-5 md:px-6 md:pb-6">
        <div aria-hidden="true" className="my-4 h-px bg-gold/30" />
        <p className="text-[15px] leading-[1.6] text-muted">{body}</p>
      </div>
    </article>
  );
}
