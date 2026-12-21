import type { ComponentProps } from "react";
import { LinkButton } from "@/components/ui";
import { CLASSES_ENABLED } from "@/lib/features";
import { registerPath } from "@/lib/registration-flow";
import { registerLabel } from "@/lib/tournament-status";
import { LiveBoard } from "./live-board";
import { TournamentChip } from "./tournament-chip";

// The three points under the buttons.
const HERO_POINTS = [
  "Participate in forthcoming Regional Invitational Tournaments and champion the Nagarathar community.",
  "The program is accessible across all skill tiers, with no prior rating requirement.",
  "Comprehensive Online Masterclasses will be launched shortly.",
];

/**
 * Home page hero: headline and calls to action beside the Live Board, on warm
 * ivory with a faint Athangudi tile pattern and a soft green glow behind the
 * board (the board's own dark-square colour).
 */
export function HomeHero({
  nextTournament,
  timeLeft,
}: {
  nextTournament:
    | (NonNullable<ComponentProps<typeof TournamentChip>["tournament"]> & { entryFee: number })
    | null;
  timeLeft: ComponentProps<typeof TournamentChip>["timeLeft"];
}) {
  return (
    <section className={"hero-ivory relative overflow-hidden text-charcoal"}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="athangudi-tile" width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M32 4 60 32 32 60 4 32Z"
              fill="none"
              stroke="var(--gold-ink)"
              strokeWidth="1"
            />
            <path
              d="M32 18 46 32 32 46 18 32Z"
              fill="none"
              stroke="var(--gold-ink)"
              strokeWidth="1"
            />
            <circle cx="32" cy="32" r="1.6" fill="var(--gold-ink)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#athangudi-tile)" opacity="0.05" />
      </svg>

      <div className="relative mx-auto max-w-6xl px-4 pb-[clamp(6rem,12svh,8rem)] pt-[clamp(1.5rem,4svh,2.5rem)] lg:pt-[clamp(2.5rem,5svh,3rem)]">
        {/* Desktop: text | board in row 1, the text centred on the board alone;
            the tournament card sits under the board in row 2. Mobile: one column. */}
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-0">
          {/* On desktop the text doesn't set row 1's height: it's centred on the board, so
              the card stays right under the board and on screen. When the text is taller
              than the board (short laptop screens) it starts at the board's top and runs
              on below it instead of rising under the header (safe centring). */}
          <div className="lg:relative lg:col-span-6 lg:row-start-1">
            <div className="flex flex-col items-start gap-5 lg:absolute lg:inset-0 lg:justify-center-safe">
              {/* Not animated: it's the page's LCP element, and an element that starts at
                opacity 0 isn't counted until much later. The rest still fades up. */}
              <h1
                className="max-w-[34rem] font-display font-bold tracking-tight"
                style={{
                  fontSize: "clamp(2.25rem, 1.5rem + 2.4vw, 3.5rem)",
                  lineHeight: 1.08,
                }}
              >
                {CLASSES_ENABLED
                  ? "Chess tournaments and coaching, built for your community."
                  : "Chess tournaments built for your community."}
              </h1>
              <p
                className={"animate-fade-up max-w-[52ch] text-lg text-charcoal/75"}
                style={{ animationDelay: "160ms" }}
              >
                {CLASSES_ENABLED
                  ? "Register for upcoming local tournaments, join online chess classes, and represent your community — no rating required to get started."
                  : "Register for upcoming local tournaments and represent your community — no rating required to get started. Online classes are coming soon."}
              </p>
              <div
                className="animate-fade-up flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4"
                style={{ animationDelay: "240ms" }}
              >
                {/* Register for the open tournament first; the list is the fallback. */}
                {nextTournament && (
                  <LinkButton
                    href={registerPath(nextTournament.slug)}
                    className="w-full py-3 sm:w-auto"
                  >
                    {registerLabel(nextTournament.entryFee)}
                  </LinkButton>
                )}
                <LinkButton
                  href="/tournaments"
                  variant={nextTournament ? "outline" : "primary"}
                  className="w-full py-3 sm:w-auto"
                >
                  View Tournaments
                </LinkButton>
              </div>
              <div
                className={
                  "animate-fade-up flex max-w-[52ch] flex-col gap-y-2 pt-1 text-sm text-charcoal/75"
                }
                style={{ animationDelay: "300ms" }}
              >
                {/* Text in its own box, so a wrapped line starts under the text, not the tick. */}
                {HERO_POINTS.map((point) => (
                  <span key={point} className="flex items-start gap-1.5">
                    <span className="flex-none text-gold-ink" aria-hidden="true">
                      ✓
                    </span>
                    <span className="min-w-0">{point}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            className="animate-fade-up lg:col-span-6 lg:col-start-7 lg:row-start-1"
            style={{ animationDelay: "200ms" }}
          >
            {/* Board width tracks viewport height (svh) so board + card fit one
                screen on laptops (1366×768 and up), capped at 500px on big ones.
                The section's bottom padding is deeper than the stats strip's overlap
                (-mt-8 / -mt-12 in page.tsx), so the strip never covers the card. */}
            <div className="relative mx-auto w-full max-w-[420px] lg:max-w-[clamp(20rem,calc(100svh-430px),500px)]">
              <div
                className="hero-glow pointer-events-none absolute -inset-[22%]"
                aria-hidden="true"
              />
              <LiveBoard className="relative w-full" />
            </div>
          </div>

          {/* Same width as the board above it. 24px under the board (the grid's 40px row gap, less 16). */}
          <div
            className="animate-fade-up -mt-4 lg:col-span-6 lg:col-start-7 lg:row-start-2 lg:mt-6"
            style={{ animationDelay: "250ms" }}
          >
            <div className="mx-auto w-full max-w-[420px] lg:max-w-[clamp(20rem,calc(100svh-430px),500px)]">
              <TournamentChip
                tournament={nextTournament}
                timeLeft={timeLeft}
                className="relative z-10"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
