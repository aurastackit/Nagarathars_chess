import { endOfDayIST } from "@/lib/datetime";

type CloseOverride = {
  /** The exact instant registration closes. */
  closesAt: Date;
  /** The closing time as people read it, e.g. in "submitted on or before …". */
  label: string;
  /** Shown on the Register card and the registration notice while registration is open. */
  openText: string;
};

/**
 * ONE-OFF, agreed by the committee: registration for the 27 Dec 2026 Nagarathar's Chess
 * Championship reopened until 11:00 AM IST on the day, although its stored deadline
 * (Tournament.registrationDeadline) is 26 Dec 2026.
 * TODO: remove this override after 27 Dec 2026 (see TODO.md). With no entry here every
 * tournament closes at 23:59:59 IST on its stored deadline date, as before.
 */
const CLOSE_OVERRIDES: Record<string, CloseOverride> = {
  "nagarthar-s-chess-championship-mv6su84w": {
    closesAt: new Date("2026-12-27T11:00:00+05:30"),
    label: "27 Dec 2026 at 11:00 AM IST",
    openText: "Registration closes today, 27 Dec 2026, at 11:00 AM IST",
  },
};

/** Slugs with a one-off closing time (their stored deadline may already be past). */
export const REGISTRATION_OVERRIDE_SLUGS = Object.keys(CLOSE_OVERRIDES);

/** This tournament's one-off closing time, or null (it closes on its stored deadline). */
export function registrationCloseOverride(slug: string | undefined): CloseOverride | null {
  return (slug && CLOSE_OVERRIDES[slug]) || null;
}

/**
 * The instant registration closes: the tournament's one-off override if it has one,
 * otherwise 23:59:59 IST on its stored deadline date. Every open/closed check and
 * countdown uses this.
 */
export function registrationClosesAt(tournament: {
  slug?: string;
  registrationDeadline: Date | string;
}): Date {
  return (
    registrationCloseOverride(tournament.slug)?.closesAt ?? endOfDayIST(tournament.registrationDeadline)
  );
}

/** Whether registration has closed, as of `now` (the registration API's check). */
export function isRegistrationClosed(
  tournament: { slug?: string; registrationDeadline: Date | string },
  now: Date = new Date()
): boolean {
  return now > registrationClosesAt(tournament);
}
