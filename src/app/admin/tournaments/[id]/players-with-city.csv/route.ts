import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";
import { csvDownload, playersWithCityRows } from "@/lib/admin-exports";

/** Name (City), gender, birth year, phone, age category. No header row. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdminApi())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const tournament = await prisma.tournament.findUnique({ where: { id }, select: { slug: true } });
  if (!tournament) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const rows = await playersWithCityRows(id);
  const stamp = new Date().toISOString().slice(0, 10);
  // The sample sheet has no header row, so the first row takes the header slot.
  const [first = [], ...rest] = rows;
  return csvDownload(toCsv(first.map(String), rest), `attachment; filename="${tournament.slug}-players-with-city-${stamp}.csv"`);
}
