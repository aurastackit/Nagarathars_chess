import type { Prisma } from "@prisma/client";
import { endOfDayIST } from "./datetime";

/** Handled contact messages are deleted this long after they were marked handled. */
export const HANDLED_MESSAGE_TTL_HOURS = 48;
/**
 * Email-send log rows (the email_sent / email_failed timeline events) are kept
 * this long, and also until their tournament has been over this long.
 */
export const EMAIL_LOG_TTL_DAYS = 30;
/** Email logs with no tournament are kept this long. */
export const UNLINKED_EMAIL_LOG_TTL_DAYS = 90;
export const EMAIL_LOG_TYPES = ["email_sent", "email_failed"];

const HOUR = 60 * 60 * 1000;
// endDate is midnight UTC of the last day; the tournament ends at 23:59:59.999 IST that day.
const END_OF_LAST_DAY_MS = endOfDayIST(new Date(0)).getTime();

export function handledMessageCutoff(now: Date) {
  return new Date(now.getTime() - HANDLED_MESSAGE_TTL_HOURS * HOUR);
}

export function emailLogCutoff(now: Date) {
  return new Date(now.getTime() - EMAIL_LOG_TTL_DAYS * 24 * HOUR);
}

export function unlinkedEmailLogCutoff(now: Date) {
  return new Date(now.getTime() - UNLINKED_EMAIL_LOG_TTL_DAYS * 24 * HOUR);
}

/** Only messages an admin marked handled, 48 h or more ago. Unhandled ones are never removed. */
export function handledMessagesDue(now: Date): Prisma.ContactMessageWhereInput {
  return { handledAt: { not: null, lte: handledMessageCutoff(now) } };
}

/**
 * Email-send log rows older than 30 days whose tournament ended more than 30
 * days ago (the dashboard only counts the last 7). Every email log belongs to a
 * registration in a tournament, so the 90-day rule for unlinked logs (see
 * isEmailLogDue) has nothing to match in this table.
 */
export function emailLogsDue(now: Date): Prisma.RegistrationEventWhereInput {
  const cutoff = emailLogCutoff(now);
  return {
    type: { in: EMAIL_LOG_TYPES },
    createdAt: { lt: cutoff },
    registration: {
      tournament: { endDate: { lt: new Date(cutoff.getTime() - END_OF_LAST_DAY_MS) } },
    },
  };
}

/** The same rules for one row, as the queries above apply them. */
export function isHandledMessageDue(m: { handledAt: Date | null }, now: Date) {
  return m.handledAt !== null && m.handledAt.getTime() <= handledMessageCutoff(now).getTime();
}

export function isEmailLogDue(
  e: { type: string; createdAt: Date; tournamentEndDate: Date | null },
  now: Date
) {
  if (!EMAIL_LOG_TYPES.includes(e.type)) return false;
  if (e.tournamentEndDate === null) {
    return e.createdAt.getTime() < unlinkedEmailLogCutoff(now).getTime();
  }
  const cutoff = emailLogCutoff(now).getTime();
  return e.createdAt.getTime() < cutoff && endOfDayIST(e.tournamentEndDate).getTime() < cutoff;
}

type HousekeepingDb = {
  contactMessage: {
    deleteMany(args: { where: Prisma.ContactMessageWhereInput }): Promise<{ count: number }>;
  };
  registrationEvent: {
    deleteMany(args: { where: Prisma.RegistrationEventWhereInput }): Promise<{ count: number }>;
  };
};

/** The daily housekeeping: handled messages after 48 h, email logs 30 days after their tournament. */
export async function runHousekeeping(db: HousekeepingDb, now = new Date()) {
  const [messages, emailLogs] = await Promise.all([
    db.contactMessage.deleteMany({ where: handledMessagesDue(now) }),
    db.registrationEvent.deleteMany({ where: emailLogsDue(now) }),
  ]);
  return { handledMessagesDeleted: messages.count, emailLogsDeleted: emailLogs.count };
}
