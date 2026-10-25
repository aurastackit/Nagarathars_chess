import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatRegistrationNo,
  nextRegistrationNo,
  type RegistrationSeqClient,
} from "./registration-number";

test("format: 4 digits from 0001, wider past 9999", () => {
  assert.equal(formatRegistrationNo(1), "0001");
  assert.equal(formatRegistrationNo(42), "0042");
  assert.equal(formatRegistrationNo(9999), "9999");
  assert.equal(formatRegistrationNo(12345), "12345");
});

/**
 * Fake tournament row with Postgres-like behaviour: each UPDATE … increment
 * waits for the row lock, then reads and writes atomically. Random delays
 * interleave the callers the way concurrent requests would.
 */
function fakeTournamentRow(seq = 0): RegistrationSeqClient & { calls: number } {
  let lock: Promise<void> = Promise.resolve();
  const row = { registrationSeq: seq };
  const client = {
    calls: 0,
    tournament: {
      async update() {
        client.calls++;
        await new Promise((r) => setTimeout(r, Math.random() * 5));
        const prev = lock;
        let release!: () => void;
        lock = new Promise((r) => (release = r));
        await prev;
        try {
          await new Promise((r) => setTimeout(r, Math.random() * 3));
          row.registrationSeq += 1;
          return { registrationSeq: row.registrationSeq };
        } finally {
          release();
        }
      },
    },
  };
  return client;
}

test("concurrency: 200 simultaneous submissions get 200 distinct, gap-free numbers", async () => {
  const tx = fakeTournamentRow(41);
  const numbers = await Promise.all(
    Array.from({ length: 200 }, () => nextRegistrationNo(tx, "t1"))
  );
  assert.equal(new Set(numbers).size, 200);
  const seqs = numbers.map((n) => Number(n)).sort((a, b) => a - b);
  assert.deepEqual(
    seqs,
    Array.from({ length: 200 }, (_, i) => 42 + i)
  );
  assert.equal(tx.calls, 200, "one atomic increment per submission, no separate read");
});
