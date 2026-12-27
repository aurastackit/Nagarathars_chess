import { test } from "node:test";
import assert from "node:assert/strict";
import {
  REGISTRATION_OVERRIDE_SLUGS,
  isRegistrationClosed,
  registrationCloseOverride,
  registrationClosesAt,
} from "./registration-close";
import { canRegisterFor, getTournamentStatus } from "./tournament-status";
import { endOfDayIST } from "./datetime";

// The 27 Dec 2026 championship as stored: deadline 26 Dec, one day (27 Dec). Fixed clocks only.
const SLUG = "nagarthar-s-chess-championship-mv6su84w";
const STORED = {
  status: "published",
  endDate: new Date("2026-12-27T00:00:00Z"),
  registrationDeadline: new Date("2026-12-26T00:00:00Z"),
};
const DEC27 = { slug: SLUG, ...STORED };
const OTHER = { slug: "some-other-tournament", ...STORED };
const ist = (time: string) => new Date(`2026-12-27T${time}+05:30`);

test("the 27 Dec 2026 championship closes at exactly 27 Dec 2026, 11:00 AM IST", () => {
  assert.equal(registrationClosesAt(DEC27).toISOString(), "2026-12-27T05:30:00.000Z");
  assert.deepEqual(REGISTRATION_OVERRIDE_SLUGS, [SLUG]);
  assert.equal(registrationCloseOverride(SLUG)?.label, "27 Dec 2026 at 11:00 AM IST");
  assert.equal(
    registrationCloseOverride(SLUG)?.openText,
    "Registration closes today, 27 Dec 2026, at 11:00 AM IST"
  );
});

test("before 11:00 AM IST: the page is open, the register API and uploads accept", () => {
  for (const now of [ist("06:00:00"), ist("10:59:59")]) {
    assert.ok(canRegisterFor(DEC27, now), `page + upload check open at ${now.toISOString()}`);
    assert.equal(getTournamentStatus(DEC27, now), "closing-soon", "badge: Closing soon");
    assert.equal(isRegistrationClosed(DEC27, now), false, "register API accepts");
  }
});

test("after 11:00 AM IST: the page is closed, the register API and uploads refuse", () => {
  for (const now of [ist("11:00:01"), ist("15:00:00")]) {
    assert.equal(canRegisterFor(DEC27, now), false, `page + upload check closed at ${now.toISOString()}`);
    assert.equal(getTournamentStatus(DEC27, now), "closed", "badge: Closed");
    assert.equal(isRegistrationClosed(DEC27, now), true, "register API refuses");
  }
  // After the event day it is "completed", as before.
  assert.equal(getTournamentStatus(DEC27, new Date("2026-12-28T00:00:01+05:30")), "completed");
});

test("other tournaments are unchanged: closed at 23:59:59 IST on the stored deadline", () => {
  assert.equal(registrationCloseOverride(OTHER.slug), null);
  assert.equal(registrationClosesAt(OTHER).getTime(), endOfDayIST(OTHER.registrationDeadline).getTime());
  assert.ok(canRegisterFor(OTHER, new Date("2026-12-26T23:59:00+05:30")), "open until the end of 26 Dec");
  assert.equal(canRegisterFor(OTHER, ist("06:00:00")), false, "closed on 27 Dec");
  assert.equal(isRegistrationClosed(OTHER, ist("06:00:00")), true);
  // Callers that pass no slug behave exactly as before.
  const { slug: _unused, ...noSlug } = DEC27;
  void _unused;
  assert.equal(registrationClosesAt(noSlug).getTime(), endOfDayIST(STORED.registrationDeadline).getTime());
  assert.equal(canRegisterFor(noSlug, ist("06:00:00")), false);
});

test("admin visibility still applies: a draft never opens, even before 11:00", () => {
  assert.equal(canRegisterFor({ ...DEC27, status: "draft" }, ist("10:00:00")), false);
});
