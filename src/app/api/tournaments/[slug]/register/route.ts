import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SEAT_HOLDING_STATUSES, isRegistrableStatus } from "@/lib/tournament-status";
import { ageByYear, naturalAgeCategory } from "@/lib/age-category";
import {
  createRegistrationWizardSchema,
  parseRegistrationSubmission,
} from "@/lib/registration-schema";
import { emailRegistration } from "@/lib/registration-notify";
import { TRANSACTION_TIMEOUTS, nextRegistrationNo } from "@/lib/registration-number";
import { recordRegistrationEvent } from "@/lib/registration-events";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isHoneypotTriggered } from "@/lib/honeypot";
import { EMAIL_VERIFICATION_VALIDITY_MS } from "@/lib/otp";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { isRegistrationClosed } from "@/lib/registration-close";
import { revalidateTournamentSeats } from "@/lib/revalidate-public";
import { isReadOnly, readOnlyResponse } from "@/lib/read-only";
import { alertRegistrationFailure } from "@/lib/registration-alert";
import { getPlayerEmail } from "@/lib/player-session";
import { isAcceptableUploadKey } from "@/lib/self-service";
import { checkUploadedDocuments } from "@/lib/upload-verify";
import { getOrCreatePlayer, normalizeEmail } from "@/lib/player";
import { alreadyConfirmedMessage, findConfirmedRegistration } from "@/lib/confirmed-registration";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (isReadOnly()) return readOnlyResponse();
  const { slug } = await params;
  if (!checkRateLimit(`register:${getClientIp(req)}`, 8, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests — please try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  if (isHoneypotTriggered(body)) {
    return NextResponse.json({ id: "ok", requiresPayment: false, amount: 0 }, { status: 201 });
  }

  // Dry run (the daily check in .github/workflows/daily-jobs.yml): validate the
  // body exactly as a real submission would be, then stop — nothing is written.
  if (new URL(req.url).searchParams.get("dryRun") === "1") {
    const check = createRegistrationWizardSchema().safeParse(body);
    return check.success
      ? NextResponse.json({ ok: true, dryRun: true })
      : NextResponse.json(
          {
            dryRun: true,
            error: check.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
          },
          { status: 400 }
        );
  }

  try {
    return await register(slug, body);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await alertRegistrationFailure({ status: 500, error: message, slug });
    return NextResponse.json(
      { error: "Something went wrong on our side. Please try again in a few minutes." },
      { status: 500 }
    );
  }
}

/**
 * Failures a player can't fix — the server rejecting the form's own data or
 * uploads the browser already checked, a missing tournament — also alert the
 * organisers (see registration-alert.ts). Expected ones (closed, full, already
 * registered, email not verified) don't.
 */
async function unexpected(status: number, error: string, slug: string) {
  await alertRegistrationFailure({ status, error, slug });
  return NextResponse.json({ error }, { status });
}

async function register(slug: string, body: unknown) {
  const tournament = await prisma.tournament.findUnique({ where: { slug } });
  if (!tournament || !isRegistrableStatus(tournament.status)) {
    return unexpected(404, "Tournament not found", slug);
  }
  // 23:59:59 IST on the deadline date, or a one-off closing time (lib/registration-close).
  if (isRegistrationClosed(tournament)) {
    return NextResponse.json(
      { error: "Registration is closed for this tournament" },
      { status: 400 }
    );
  }

  const parsed = parseRegistrationSubmission(body, tournament.startDate);
  if (!parsed.ok) {
    // Too young for this tournament: an expected answer (the form says so too).
    if (parsed.tooYoung) {
      return NextResponse.json({ error: parsed.message }, { status: parsed.status });
    }
    // The wizard checks every field before it submits, so the server rejecting
    // the data means the two disagree (as on 14 Oct) — nobody can register.
    return unexpected(
      parsed.status,
      `${parsed.message}${parsed.path.length ? ` (${parsed.path.join(".")})` : ""}`,
      slug
    );
  }
  const data = parsed.data;
  const playerEmail = normalizeEmail(data.email);

  // The full date of birth is stored (older rows hold 1 January of the birth year),
  // and the age category is always worked out here, never taken from the form.
  const dob = new Date(`${data.dob}T00:00:00Z`);
  const ageCategory = naturalAgeCategory(ageByYear(data.birthYear, tournament.startDate));

  // Verified recently, and in this browser: entering the code sets the player
  // cookie (player-session.ts), so a verification elsewhere doesn't count.
  const verifiedUser = await prisma.user.findUnique({ where: { email: playerEmail } });
  const verifiedRecently =
    verifiedUser?.emailVerifiedAt &&
    Date.now() - verifiedUser.emailVerifiedAt.getTime() < EMAIL_VERIFICATION_VALIDITY_MS;
  if (!verifiedRecently || (await getPlayerEmail()) !== playerEmail) {
    // verifyEmail: the wizard sends the player back to step 1 to verify again.
    return NextResponse.json(
      { error: "Please verify your email before submitting your registration", verifyEmail: true },
      { status: 400 }
    );
  }

  // An approved player can't register again with the same email.
  const approved = await findConfirmedRegistration(tournament.id, playerEmail);
  if (approved) {
    return NextResponse.json(
      {
        error: alreadyConfirmedMessage(approved.registrationNo, playerEmail),
        alreadyConfirmed: true,
      },
      { status: 409 }
    );
  }

  // The documents must be this tournament's fresh uploads, and really be what they claim.
  if (
    !isAcceptableUploadKey(data.ageProofKey, "ageProof", tournament.slug, null) ||
    !isAcceptableUploadKey(data.passportPhotoKey, "passportPhoto", tournament.slug, null)
  ) {
    return unexpected(400, "Please upload your documents again.", slug);
  }
  const documentProblem = await checkUploadedDocuments([
    { kind: "ageProof", key: data.ageProofKey },
    { kind: "passportPhoto", key: data.passportPhotoKey },
  ]);
  if (documentProblem) return unexpected(400, documentProblem.problem, slug);

  const requiresPayment = tournament.entryFee > 0 && isRazorpayConfigured();

  let registrationId: string;
  try {
    registrationId = await prisma.$transaction(async (tx) => {
      // Taking the number first locks the tournament row until this transaction
      // ends, so simultaneous submissions queue up: no duplicate numbers, and the
      // seat check below can't be raced. A rollback (e.g. FULL) returns the number.
      const registrationNo = await nextRegistrationNo(tx, tournament.id);
      if (tournament.maxParticipants !== null) {
        const count = await tx.registration.count({
          where: { tournamentId: tournament.id, status: { in: SEAT_HOLDING_STATUSES } },
        });
        if (count >= tournament.maxParticipants) {
          throw new Error("FULL");
        }
      }
      // Each child registered with a parent's email gets their own profile (src/lib/player.ts).
      const player = await getOrCreatePlayer(
        { email: playerEmail, fullName: data.fullName, dob },
        tx
      );
      const registration = await tx.registration.create({
        data: {
          tournamentId: tournament.id,
          playerId: player.id,
          fullName: data.fullName,
          // Stored lower-cased and trimmed, so capitals can't split one person in two.
          email: playerEmail,
          phone: data.phone,
          dob,
          gender: data.gender || null,
          city: data.city || null,
          address: data.address || null,
          fideId: data.fideId || null,
          rating: data.rating ? Number(data.rating) : null,
          kovil: data.kovil || null,
          pirivu: data.pirivu || null,
          native: data.native || null,
          fatherName: data.fatherName || null,
          motherName: data.motherName || null,
          fatherGrandparents: data.fatherGrandparents || null,
          motherGrandparents: data.motherGrandparents || null,
          motherNative: data.motherNative || null,
          motherKovil: data.motherKovil || null,
          motherPirivu: data.motherPirivu || null,
          sangamMember: data.sangamMember,
          sangamName: data.sangamMember ? data.sangamName || null : null,
          ageProofType: data.ageProofType,
          ageProofKey: data.ageProofKey,
          passportPhotoKey: data.passportPhotoKey,
          consentAccepted: data.consentAccepted,
          guardianName: data.guardianName || null,
          guardianConsent: data.guardianConsent,
          ageCategory,
          registrationNo,
          status: "pending",
          paymentStatus: requiresPayment ? "pending" : "not_required",
        },
      });
      await recordRegistrationEvent(tx, {
        registrationId: registration.id,
        type: "submitted",
        actor: { type: "player", email: playerEmail },
        note: registrationNo,
      });
      return registration.id;
    }, TRANSACTION_TIMEOUTS);
  } catch (err) {
    if (err instanceof Error && err.message === "FULL") {
      return NextResponse.json({ error: "This tournament is full" }, { status: 400 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        {
          error: "You've already registered for this tournament with this email and year of birth",
        },
        { status: 409 }
      );
    }
    throw err;
  }

  revalidateTournamentSeats(tournament.slug);

  // Best effort: the registration has succeeded whatever happens to the email.
  if (!requiresPayment) {
    await emailRegistration(registrationId, "received");
  }

  return NextResponse.json(
    { id: registrationId, requiresPayment, amount: tournament.entryFee },
    { status: 201 }
  );
}
