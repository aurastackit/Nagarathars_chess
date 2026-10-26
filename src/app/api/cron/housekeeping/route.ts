import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runHousekeeping } from "@/lib/housekeeping";
import { cronAuthError } from "@/lib/cron-auth";
import { isReadOnly, readOnlyResponse } from "@/lib/read-only";

/**
 * Called once a day by .github/workflows/daily-jobs.yml with
 * `Authorization: Bearer $CRON_SECRET`: deletes contact messages 48 h after
 * they were marked handled (unhandled ones are kept) and email-send log rows
 * older than 30 days (see lib/housekeeping).
 */
export async function POST(req: Request) {
  if (isReadOnly()) return readOnlyResponse();
  const denied = cronAuthError(req);
  if (denied) return denied;
  const result = await runHousekeeping(prisma);
  console.log("[cron] housekeeping:", JSON.stringify(result));
  return NextResponse.json(result);
}
