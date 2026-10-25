import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { prisma } from "@/lib/prisma";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const KEY_LEN = 64;

/** Admin emails are compared lower-cased and trimmed. */
export function normalizeAdminEmail(email: string) {
  return email.trim().toLowerCase();
}

/** `scrypt$<salt hex>$<hash hex>` — only this is stored, never the password. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LEN);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

/** Constant-time check. A missing user still does the same work (pass `null`), so timing doesn't reveal which emails exist. */
export async function verifyPassword(password: string, stored: string | null) {
  const [scheme, saltHex, hashHex] = (stored ?? "scrypt$00$00").split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length || KEY_LEN);
  return stored !== null && expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Goes in the session cookie. It changes when the user's password does, so
 * resetting a password signs that admin out everywhere.
 */
export function adminUserVersion(passwordHash: string) {
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

export function findAdminUserByEmail(email: string) {
  return prisma.adminUser.findUnique({ where: { email: normalizeAdminEmail(email) } });
}
