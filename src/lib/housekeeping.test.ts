import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emailLogsDue,
  handledMessagesDue,
  isEmailLogDue,
  isHandledMessageDue,
  runHousekeeping,
} from "./housekeeping";

const now = new Date("2026-10-27T06:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);
const daysAgo = (d: number) => hoursAgo(d * 24);

test("handled messages are deleted 48 h after they were handled; unhandled ones never", () => {
  assert.equal(isHandledMessageDue({ handledAt: hoursAgo(49) }, now), true);
  assert.equal(isHandledMessageDue({ handledAt: hoursAgo(48) }, now), true, "exactly 48 h");
  assert.equal(isHandledMessageDue({ handledAt: hoursAgo(47) }, now), false);
  assert.equal(isHandledMessageDue({ handledAt: null }, now), false, "unhandled is kept");
  // The query the daily job runs: only handled rows, at or before the cut-off.
  assert.deepEqual(handledMessagesDue(now), { handledAt: { not: null, lte: hoursAgo(48) } });
});

// Tournament dates are stored as midnight UTC of the calendar day.
const ended = (iso: string) => new Date(`${iso}T00:00:00Z`);

test("email logs are deleted only when 30+ days old AND their tournament ended 30+ days ago", () => {
  const log = (type: string, createdAt: Date, tournamentEndDate: Date | null) =>
    isEmailLogDue({ type, createdAt, tournamentEndDate }, now);
  // now is 27 Oct 2026; 30 days back is 27 Sep 2026.
  assert.equal(log("email_sent", daysAgo(60), ended("2026-09-20")), true);
  assert.equal(log("email_failed", daysAgo(31), ended("2026-09-20")), true);
  assert.equal(log("email_sent", daysAgo(29), ended("2026-09-20")), false, "log under 30 days");
  assert.equal(log("email_sent", daysAgo(60), ended("2026-10-10")), false, "ended under 30 days ago");
  assert.equal(log("email_sent", daysAgo(60), ended("2026-12-05")), false, "tournament not finished");
  // The last day counts in full (until 23:59:59.999 IST), so 26 Sep ended just over 30 days ago.
  assert.equal(log("email_sent", daysAgo(60), ended("2026-09-26")), true);
  assert.equal(log("email_sent", daysAgo(60), ended("2026-09-27")), false);
  // Logs with no tournament: 90 days.
  assert.equal(log("email_sent", daysAgo(91), null), true);
  assert.equal(log("email_sent", daysAgo(89), null), false);
  // Other timeline events are never touched.
  assert.equal(log("confirmed", daysAgo(400), ended("2025-01-01")), false);
});

test("the email-log query applies the same tournament rule", () => {
  const cutoff = daysAgo(30);
  const where = emailLogsDue(now);
  assert.deepEqual(where.type, { in: ["email_sent", "email_failed"] });
  assert.deepEqual(where.createdAt, { lt: cutoff });
  const endBefore = (where.registration as { tournament: { endDate: { lt: Date } } }).tournament
    .endDate.lt;
  // Same boundary as isEmailLogDue: a 26 Sep end date matches, 27 Sep doesn't.
  assert.ok(ended("2026-09-26") < endBefore);
  assert.ok(!(ended("2026-09-27") < endBefore));
});

test("the daily job deletes with exactly those rules and reports the counts", async () => {
  const calls: unknown[] = [];
  const db = {
    contactMessage: {
      deleteMany: async (args: unknown) => (calls.push(["messages", args]), { count: 2 }),
    },
    registrationEvent: {
      deleteMany: async (args: unknown) => (calls.push(["events", args]), { count: 5 }),
    },
  };
  assert.deepEqual(await runHousekeeping(db, now), {
    handledMessagesDeleted: 2,
    emailLogsDeleted: 5,
  });
  assert.deepEqual(calls, [
    ["messages", { where: handledMessagesDue(now) }],
    ["events", { where: emailLogsDue(now) }],
  ]);
});
