import { prisma } from "@/lib/prisma";

/**
 * The approved (confirmed) registration, if any, that this email already has in
 * a tournament. An approved player can't register again with the same email.
 */
export function findConfirmedRegistration(tournamentId: string, email: string) {
  return prisma.registration.findFirst({
    where: { tournamentId, email, status: "confirmed" },
    orderBy: { registeredAt: "asc" },
    select: { registrationNo: true },
  });
}

export function alreadyConfirmedMessage(registrationNo: string | null, email: string) {
  return `${email} is already approved for this tournament${registrationNo ? ` (registration no. ${registrationNo})` : ""}. An approved player can't register again with the same email.`;
}
