import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";
import { toXlsxBuffer } from "@/lib/xlsx";
import { ageCategoryLabel } from "@/lib/age-category";
import { formatDateTimeIST } from "@/lib/format";
import { WAITLIST_INTEREST_LABEL } from "@/lib/validations";

type Table = { name: string; headers: string[]; rows: (string | number | null)[][] };

/** Contact-form messages, newest first. */
export async function contactMessagesTable(): Promise<Table> {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return {
    name: "Messages",
    headers: ["Received (IST)", "Name", "Email", "Message"],
    rows: messages.map((m) => [formatDateTimeIST(m.createdAt), m.name, m.email, m.message]),
  };
}

/** Online-classes waitlist, newest first. */
export async function waitlistTable(): Promise<Table> {
  const entries = await prisma.classWaitlist.findMany({ orderBy: { createdAt: "desc" } });
  return {
    name: "Waitlist",
    headers: ["Joined (IST)", "Email", "Phone", "Interested in"],
    rows: entries.map((w) => [
      formatDateTimeIST(w.createdAt),
      w.email,
      w.phone ?? "",
      w.interestLevel ? (WAITLIST_INTEREST_LABEL[w.interestLevel] ?? w.interestLevel) : "",
    ]),
  };
}

/**
 * A CSV download. Sent as raw bytes with a non-text content type: Amplify's
 * response layer decodes text/* bodies as text, which silently drops the
 * byte-order mark Excel needs to read Tamil correctly.
 */
export function csvDownload(csv: string, disposition: string) {
  return new NextResponse(new Uint8Array(Buffer.from(csv, "utf8")), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": disposition,
    },
  });
}

/** A table as a CSV or XLSX download named `<filename>-<yyyy-mm-dd>.<ext>`. */
export function exportResponse(table: Table, format: "csv" | "xlsx", filename: string) {
  const stamp = new Date().toISOString().slice(0, 10);
  const disposition = `attachment; filename="${filename}-${stamp}.${format}"`;
  if (format === "csv") return csvDownload(toCsv(table.headers, table.rows), disposition);
  return new NextResponse(new Uint8Array(toXlsxBuffer(table.name, table.headers, table.rows)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": disposition,
    },
  });
}

/** Compact player list for one tournament: "Name (City)", gender, birth year, phone, age category. */
export async function playersWithCityRows(tournamentId: string) {
  const registrations = await prisma.registration.findMany({
    where: { tournamentId },
    orderBy: { registeredAt: "asc" },
    select: { fullName: true, city: true, gender: true, dob: true, phone: true, ageCategory: true },
  });
  return registrations.map((r) => [
    r.city ? `${r.fullName} (${r.city})` : r.fullName,
    r.gender ? r.gender.charAt(0).toUpperCase() : "",
    r.dob ? r.dob.getUTCFullYear() : "",
    r.phone,
    ageCategoryLabel(r.ageCategory),
  ]);
}
