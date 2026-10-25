import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { toXlsxBuffer } from "@/lib/xlsx";
import { playersWithCityRows } from "@/lib/admin-exports";

/** Name (City), gender, birth year, phone, age category. Header row in the sheet. */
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
  return new NextResponse(new Uint8Array(toXlsxBuffer("Players", ["Name", "Gender", "Birth year", "Phone", "Age category"], rows)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${tournament.slug}-players-with-city-${stamp}.xlsx"`,
    },
  });
}
