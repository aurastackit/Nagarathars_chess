"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/require-admin";
import { logAdminAction } from "@/lib/audit-log";

/** Marks a contact message handled (who and when); the daily housekeeping deletes it 48 h later. */
export async function markMessageHandled(formData: FormData) {
  const session = await requireAdminPage();
  const id = String(formData.get("id") ?? "");
  const admin = session.user!.email!;
  const m = await prisma.contactMessage.updateMany({
    where: { id, handledAt: null },
    data: { handledAt: new Date(), handledBy: admin },
  });
  if (m.count) {
    await logAdminAction({
      actorEmail: admin,
      action: "message.handled",
      targetType: "ContactMessage",
      targetId: id,
      summary: "Marked a contact message as handled",
    });
  }
  revalidatePath("/admin/messages");
}

/** Deletes a contact message for good (after the admin confirms). */
export async function deleteMessage(formData: FormData) {
  const session = await requireAdminPage();
  const id = String(formData.get("id") ?? "");
  const m = await prisma.contactMessage.findUnique({
    where: { id },
    select: { name: true, email: true },
  });
  if (!m) return;
  await prisma.contactMessage.delete({ where: { id } });
  await logAdminAction({
    actorEmail: session.user!.email!,
    action: "message.delete",
    targetType: "ContactMessage",
    targetId: id,
    summary: `Deleted the contact message from ${m.name} (${m.email})`,
  });
  revalidatePath("/admin/messages");
}
