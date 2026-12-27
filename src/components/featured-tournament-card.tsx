import Link from "next/link";
import { Card, LinkButton } from "@/components/ui";
import { Countdown } from "@/components/countdown";
import {
  TournamentBadges,
  TournamentPoster,
  type TournamentCardData,
} from "@/components/tournament-card";
import { formatDateRange } from "@/lib/format";
import { capitalizeWords } from "@/lib/text";
import { registerPath } from "@/lib/registration-flow";
import { canRegisterFor, registerLabel } from "@/lib/tournament-status";
import { registrationClosesAt } from "@/lib/registration-close";
import type { TimeLeft } from "@/lib/countdown-format";

/**
 * Home page "Upcoming tournaments" when only one is coming up: one wide card,
 * poster on the left and details, the registration countdown and the Register
 * button on the right (stacked on phones).
 */
export function FeaturedTournamentCard({
  tournament: t,
  timeLeft,
}: {
  tournament: TournamentCardData;
  /** Time to the registration deadline, computed on the server (see Countdown). */
  timeLeft: TimeLeft;
}) {
  const open = canRegisterFor(t);
  const seatsUsed = t._count.registrations;
  const seatsPct = t.maxParticipants
    ? Math.min(100, Math.round((seatsUsed / t.maxParticipants) * 100))
    : null;

  return (
    <Card className="grid overflow-hidden md:grid-cols-2">
      <TournamentPoster
        tournament={t}
        sizes="(max-width: 768px) 100vw, 50vw"
        className="aspect-video w-full md:aspect-auto md:h-full md:min-h-72"
      />

      <div className="flex flex-col p-5 sm:p-8">
        <TournamentBadges tournament={t} />
        <h3 className="h2 mt-3 text-charcoal">
          <Link href={`/tournaments/${t.slug}`} className="hover:underline">
            {t.title}
          </Link>
        </h3>
        <p className="mt-2 text-muted">
          {formatDateRange(t.startDate, t.endDate)} &middot; {capitalizeWords(t.venue)},{" "}
          {capitalizeWords(t.city)}
        </p>

        {t.maxParticipants && seatsPct !== null && (
          <div className="mt-4 max-w-sm">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-charcoal/10">
              <div
                className={`h-full rounded-full ${seatsPct >= 90 ? "bg-gold" : "bg-charcoal/40"}`}
                style={{ width: `${seatsPct}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              {seatsUsed} / {t.maxParticipants} seats filled
            </p>
          </div>
        )}

        {open ? (
          <div className="mt-6 max-w-sm">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Registration closes in
            </p>
            <Countdown
              target={registrationClosesAt(t).toISOString()}
              initialTimeLeft={timeLeft}
              boxes
            />
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <LinkButton href={registerPath(t.slug)} className="py-3">
                {registerLabel(t.entryFee)}
              </LinkButton>
              <Link
                href={`/tournaments/${t.slug}`}
                className="text-center text-sm font-semibold text-gold-ink hover:underline sm:text-left"
              >
                View details &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <LinkButton href={`/tournaments/${t.slug}`} variant="outline">
              View details
            </LinkButton>
          </div>
        )}
      </div>
    </Card>
  );
}
