import { test } from "node:test";
import assert from "node:assert/strict";
import { getTournamentStats } from "./tournament-stats";

const day = (s: string) => new Date(`${s}T00:00:00Z`);

test("tournament stats: every listed tournament is hosted; test and draft events never count", () => {
  const now = new Date("2026-10-24T06:00:00Z");
  const january = {
    status: "published",
    city: "Chennai",
    startDate: day("2026-01-04"),
    endDate: day("2026-01-04"),
    registrationDeadline: day("2025-12-28"),
  };
  const december = {
    status: "published",
    city: " chennai ",
    startDate: day("2026-12-27"),
    endDate: day("2026-12-27"),
    registrationDeadline: day("2026-11-17"),
  };
  // Unlisted (test mode) and drafts are left out of all three, past or upcoming.
  const qa = { ...december, status: "unlisted", city: "Madurai" };
  const qaPast = { ...january, status: "unlisted", city: "Karaikudi" };
  const draft = { ...january, status: "draft", city: "Trichy" };

  assert.deepEqual(getTournamentStats([january, december, qa, qaPast, draft], now), {
    hosted: 2,
    cities: 1,
    completed: 1,
  });
  // An admin may mark the past event completed or closed: still hosted and completed.
  assert.deepEqual(getTournamentStats([{ ...january, status: "completed" }, december], now), {
    hosted: 2,
    cities: 1,
    completed: 1,
  });
  // An event on today's date isn't completed until the day ends in India.
  const today = { ...december, startDate: day("2026-10-24"), endDate: day("2026-10-24") };
  assert.deepEqual(getTournamentStats([today], now), { hosted: 1, cities: 1, completed: 0 });
  assert.deepEqual(getTournamentStats([], now), { hosted: 0, cities: 0, completed: 0 });
});
