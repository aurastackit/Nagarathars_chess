import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/player";
import { findConfirmedRegistration } from "@/lib/confirmed-registration";

const bodySchema = z.object({ email: z.string().trim().email().max(120) });

/**
 * Asked before the verification code is sent: is this email already approved for
 * this tournament? Only the registration number comes back (the email is the one
 * the caller typed), and the endpoint is rate-limited like the code request.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!checkRateLimit(`email-check:${getClientIp(req)}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests — please try again shortly." },
      { status: 429 }
    );
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  }
  const { slug } = await params;
  const tournament = await prisma.tournament.findUnique({ where: { slug }, select: { id: true } });
  if (!tournament) return NextResponse.json({ alreadyConfirmed: false });
  const found = await findConfirmedRegistration(tournament.id, normalizeEmail(parsed.data.email));
  return NextResponse.json(
    found
      ? { alreadyConfirmed: true, registrationNo: found.registrationNo }
      : { alreadyConfirmed: false }
  );
}
