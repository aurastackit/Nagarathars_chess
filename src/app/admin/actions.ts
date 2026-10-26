"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/require-admin";
import { logAdminAction } from "@/lib/audit-log";

/**
 * Hides one "Needs attention" item for this admin only. It shows again once
 * the item's state changes (a new status or edit), because the stored state
 * no longer matches.
 */
export async function dismissAttention(formData: FormData) {
  const session = await requireAdminPage();
  const adminEmail = session.user!.email!;
  const itemId = String(formData.get("itemId") ?? "").slice(0, 100);
  const itemState = String(formData.get("itemState") ?? "").slice(0, 100);
  if (!itemId || !itemState) return;
  await prisma.adminDismissal.upsert({
    where: { adminEmail_itemId: { adminEmail, itemId } },
    create: { adminEmail, itemId, itemState },
    update: { itemState, createdAt: new Date() },
  });
  revalidatePath("/admin");
}

/**
 * Deletes the failed-email log entries (for the dashboard's tournament, or
 * all tournaments) once an admin has dealt with them.
 */
export async function clearFailedEmails(formData: FormData) {
  const session = await requireAdminPage();
  const tournamentId = String(formData.get("tournamentId") ?? "") || null;
  const { count } = await prisma.registrationEvent.deleteMany({
    where: {
      type: "email_failed",
      ...(tournamentId ? { registration: { tournamentId } } : {}),
    },
  });
  if (count) {
    await logAdminAction({
      actorEmail: session.user!.email!,
      action: "email.clear_failed",
      targetType: "Email",
      targetId: tournamentId ?? "all",
      summary: `Cleared ${count} failed-email log entr${count === 1 ? "y" : "ies"}${tournamentId ? "" : " (all tournaments)"}`,
    });
  }
  revalidatePath("/admin");
}
