import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteObjects, listKeys } from "@/lib/s3";
import { logAdminAction } from "@/lib/audit-log";
import { revalidateTournamentSeats } from "@/lib/revalidate-public";

/**
 * Deletes one registration for good — the single Delete and the bulk delete
 * both come here: the row (and its timeline), then its stored files (photo,
 * age proof, cached ID cards) from S3, logged in AdminActivityLog with any
 * files S3 refused. Null if the registration no longer exists.
 */
export async function deleteRegistrationWithFiles(id: string, actorEmail: string) {
  const r = await prisma.registration.findUnique({
    where: { id },
    select: {
      fullName: true,
      registrationNo: true,
      tournamentId: true,
      passportPhotoKey: true,
      ageProofKey: true,
      tournament: { select: { title: true, slug: true } },
    },
  });
  if (!r) return null;
  const label = r.registrationNo ?? "no number";

  await prisma.registration.delete({ where: { id } });
  const cachedCards = (await listKeys(`id-cards/${id}/`)) ?? [];
  const docs = await deleteObjects([r.passportPhotoKey ?? "", r.ageProofKey ?? "", ...cachedCards]);
  const docsNote = docs.failed.length
    ? `; ${docs.failed.length} stored file(s) couldn't be deleted: ${docs.failed.map((f) => `${f.key} (${f.error})`).join(", ")}`
    : docs.deleted.length
      ? `; ${docs.deleted.length} stored file(s) deleted`
      : "";
  await logAdminAction({
    actorEmail,
    action: "registration.delete",
    targetType: "Registration",
    targetId: id,
    summary: `Deleted ${r.fullName}'s registration (${label}) for "${r.tournament.title}"${docsNote}`,
  });

  revalidatePath(`/admin/registrations/${id}`);
  revalidatePath("/admin/registrations");
  revalidatePath("/admin");
  revalidatePath(`/admin/tournaments/${r.tournamentId}`);
  revalidatePath(`/registration/${id}`);
  revalidateTournamentSeats(r.tournament.slug);

  return {
    registrationNo: r.registrationNo,
    fullName: r.fullName,
    filesFailed: docs.failed,
  };
}
