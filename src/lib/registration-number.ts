/**
 * Registration numbers: a 4-digit per-tournament sequence across all age
 * categories, from Tournament.registrationSeq (0001, 0002, ...). Registrations
 * made before this format keep their old NCC{YY}-{CAT}-{NNNN} numbers.
 */
export function formatRegistrationNo(seq: number) {
  // Past 9999 the number simply gets wider rather than wrapping.
  return String(seq).padStart(4, "0");
}

/**
 * Every query inside an interactive transaction is a round trip to the
 * database in Sydney; Prisma's default 5 s limit is too tight for the
 * registration transaction's five queries.
 */
export const TRANSACTION_TIMEOUTS = { maxWait: 10_000, timeout: 30_000 };

/** The slice of a Prisma transaction client this needs (so tests can pass a fake). */
export type RegistrationSeqClient = {
  tournament: {
    update(args: {
      where: { id: string };
      data: { registrationSeq: { increment: number } };
      select: { registrationSeq: true };
    }): Promise<{ registrationSeq: number }>;
  };
};

/**
 * Takes the next number for a tournament. Call inside the transaction that
 * creates the registration: the increment is a single
 * `UPDATE … SET "registrationSeq" = "registrationSeq" + 1 RETURNING …`, which
 * locks the tournament row until the transaction ends, so concurrent
 * submissions queue up and can never get the same number (the unique index on
 * (tournamentId, registrationNo) is the backstop). If the transaction rolls
 * back, so does the increment — no gaps from failed submissions.
 */
export async function nextRegistrationNo(tx: RegistrationSeqClient, tournamentId: string) {
  const { registrationSeq } = await tx.tournament.update({
    where: { id: tournamentId },
    data: { registrationSeq: { increment: 1 } },
    select: { registrationSeq: true },
  });
  return formatRegistrationNo(registrationSeq);
}
