import { z } from "@/lib/zod";
import { MIN_PLAYER_AGE, ageByYear, mightBeMinor, minimumAgeMessage } from "@/lib/age-category";
import { KOVILS, NO_PIRIVU, kovilWithoutPirivus } from "@/lib/kovils";

// Letters in any script (names are often written in Tamil too) plus the
// punctuation real names and places use.
const PERSON_NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
const PLACE_NAME = /^[\p{L}\p{M}][\p{L}\p{M} .,'-]*$/u;
const NAME_LIST = /^[\p{L}\p{M}][\p{L}\p{M} .,'&/-]*$/u;
// A Sangam's name may carry a number or brackets, e.g. "Chennai Nagarathar Sangam (South)".
const SANGAM_NAME = /^[\p{L}\p{M}\d][\p{L}\p{M}\d .,'&()/-]*$/u;

// Indian mobile numbers: exactly 10 digits, starting 6-9 (the form strips +91 / 0).
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

export const AGE_PROOF_TYPES = [
  { value: "aadhaar_masked", label: "Aadhaar card (masked)" },
  { value: "birth_certificate", label: "Birth certificate" },
  { value: "school_id", label: "School ID" },
] as const;

/** A required name: letters, spaces and . ' - only. */
function personName(enterMessage: string, label: string) {
  return z
    .string()
    .trim()
    .min(2, enterMessage)
    .max(80, `${label} is too long`)
    .regex(PERSON_NAME, `${label} can only have letters, spaces and . ' -`);
}

/** A required place (city, native): letters, spaces and . , ' - only. */
function placeName(enterMessage: string, label: string) {
  return z
    .string()
    .trim()
    .min(2, enterMessage)
    .max(60, `${label} is too long`)
    .regex(PLACE_NAME, `${label} can only have letters, spaces and . , ' -`);
}

/** A required list of names (e.g. grandparents): letters, spaces and . , ' & / - only. */
function nameList(enterMessage: string, label: string) {
  return (
    z
      .string()
      .trim()
      .min(2, enterMessage)
      .max(120, `${label} is too long`)
      // Checked only once something is typed, so an empty field shows just "Enter …".
      .refine(
        (v) => v.length < 2 || NAME_LIST.test(v),
        `${label} can only have letters, spaces and . , ' & / -`
      )
  );
}

/**
 * The wizard's field set as one schema, shared by the form, the register API
 * and the self-service update API. Everything is required except the Sangam
 * tick box, rating and FIDE ID (which most local players don't have: they're
 * checked only when filled in). A Pirivu is asked only for a Kovil that has
 * Pirivus; otherwise "NA" is saved. The age category isn't a field: it's
 * worked out from the year of birth. With the tournament's start date, players
 * under MIN_PLAYER_AGE in the tournament year are turned away.
 */
export function createRegistrationWizardSchema(tournamentStartDate?: Date) {
  const thisYear = new Date().getFullYear();

  return (
    z
      .object({
        // Step 1: Player
        fullName: personName("Enter your full name", "Full name"),
        email: z.string().trim().email("Enter a valid email address").max(120, "Email is too long"),
        phone: z
          .string()
          .trim()
          .regex(
            INDIAN_MOBILE,
            "Enter a valid 10-digit mobile number (starting with 6, 7, 8 or 9)"
          ),
        // Date of birth as the date input gives it: YYYY-MM-DD. `birthYear` (a number)
        // is derived from it at the end of the schema.
        dob: z
          .string()
          .trim()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth")
          .refine((v) => isRealDate(v), "Enter a valid date of birth")
          // Before the general year check, so a too-young player sees why. A malformed
          // date (NaN year) is left to the checks above.
          .refine(
            (v) => {
              if (!tournamentStartDate) return true;
              const age = ageByYear(Number(v.slice(0, 4)), tournamentStartDate);
              return Number.isNaN(age) || age >= MIN_PLAYER_AGE;
            },
            tournamentStartDate ? minimumAgeMessage(tournamentStartDate) : ""
          )
          .refine((v) => {
            const year = Number(v.slice(0, 4));
            return year >= thisYear - 100 && year <= thisYear - 3;
          }, "Enter a valid date of birth"),
        // Choice and tick-box fields use refine() rather than z.enum / z.literal on
        // purpose: those fail in a way that makes zod skip the cross-field rules at
        // the bottom, which would hide them until the very last step.
        gender: z
          .string()
          .refine((v) => v === "male" || v === "female" || v === "other", "Select your gender"),
        city: placeName("Enter your city", "City"),
        address: z
          .string()
          .trim()
          .min(5, "Enter your full address")
          .max(200, "Address is too long (200 characters at most)"),

        // Step 2: Category (optional, but strictly formatted when filled in)
        rating: z
          .string()
          .trim()
          .regex(
            /^$|^[1-9]\d{3}$/,
            "Rating must be exactly 4 digits (1000 to 9999), or leave it blank if you don't have one"
          )
          .optional(),
        fideId: z
          .string()
          .trim()
          .regex(
            /^$|^\d{1,8}$/,
            "FIDE ID must be digits only, up to 8 digits, or leave it blank if you don't have one"
          )
          .optional(),

        // Step 3: Family
        fatherName: personName("Enter your father's name", "Father's name"),
        motherName: personName("Enter your mother's name", "Mother's name"),
        // Required (registrations from before this rule are asked for them on their next update).
        fatherGrandparents: nameList(
          "Enter your father side grandparents' names",
          "Grandparents' names"
        ),
        motherGrandparents: nameList(
          "Enter your mother side grandparents' names",
          "Grandparents' names"
        ),

        // Step 4: Community. Each Pirivu is checked against its Kovil below.
        native: placeName("Enter your native place", "Native place"),
        kovil: z.string().refine((v) => KOVILS.some((k) => k.label === v), "Select your Kovil"),
        pirivu: z.string(),
        motherNative: placeName("Enter your mother's native place", "Native place"),
        motherKovil: z
          .string()
          .refine((v) => KOVILS.some((k) => k.label === v), "Select your mother's Kovil"),
        motherPirivu: z.string(),
        sangamMember: z.boolean(),
        sangamName: z.string().trim().optional(),

        // Step 5: Documents
        ageProofType: z
          .string()
          .refine(
            (v) => AGE_PROOF_TYPES.some((t) => t.value === v),
            "Select the type of age proof you're uploading"
          ),
        ageProofKey: z.string().min(1, "Upload your age proof document"),
        passportPhotoKey: z.string().min(1, "Upload a passport-size photo"),
        consentAccepted: z
          .boolean()
          .refine((v) => v === true, "You must accept the privacy notice to continue"),
        guardianName: z.string().trim().optional(),
        guardianConsent: z.boolean(),
      })
      .superRefine((data, ctx) => {
        // A Pirivu belongs to a Kovil: it has to be one of the chosen Kovil's.
        // A Kovil without Pirivus needs none (saved as "NA" below).
        const pairs = [
          { kovil: data.kovil, pirivu: data.pirivu, path: "pirivu", message: "Select your Pirivu" },
          {
            kovil: data.motherKovil,
            pirivu: data.motherPirivu,
            path: "motherPirivu",
            message: "Select your mother's Pirivu",
          },
        ] as const;
        for (const { kovil, pirivu, path, message } of pairs) {
          const match = KOVILS.find((k) => k.label === kovil);
          if (match && match.pirivus.length > 0 && !match.pirivus.includes(pirivu)) {
            ctx.addIssue({ code: "custom", message, path: [path] });
          }
        }

        // The tick box is optional; ticking it makes the Sangam's name required.
        if (data.sangamMember) {
          const sangam = data.sangamName ?? "";
          if (sangam.length < 2) {
            ctx.addIssue({
              code: "custom",
              message: "Enter the name of your Sangam",
              path: ["sangamName"],
            });
          } else if (sangam.length > 120 || !SANGAM_NAME.test(sangam)) {
            ctx.addIssue({
              code: "custom",
              message: "Sangam name can only have letters, numbers, spaces and . , ' & ( ) / -",
              path: ["sangamName"],
            });
          }
        }

        // Players who may be under 18 need a parent/guardian's name and consent.
        if (typeof data.dob === "string" && mightBeMinor(Number(data.dob.slice(0, 4)))) {
          const guardian = data.guardianName ?? "";
          if (guardian.length < 2) {
            ctx.addIssue({
              code: "custom",
              message: "Parent/guardian name is required for players under 18",
              path: ["guardianName"],
            });
          } else if (guardian.length > 80 || !PERSON_NAME.test(guardian)) {
            ctx.addIssue({
              code: "custom",
              message: "Parent/guardian name can only have letters, spaces and . ' -",
              path: ["guardianName"],
            });
          }
          if (!data.guardianConsent) {
            ctx.addIssue({
              code: "custom",
              message: "Parent/guardian consent is required for players under 18",
              path: ["guardianConsent"],
            });
          }
        }
      })
      // The age category and the minor rule only need the year, so hand it on ready-made.
      // A Kovil without Pirivus stores "NA" (whatever the hidden field held).
      .transform((data) => ({
        ...data,
        pirivu: kovilWithoutPirivus(data.kovil) ? NO_PIRIVU : data.pirivu,
        motherPirivu: kovilWithoutPirivus(data.motherKovil) ? NO_PIRIVU : data.motherPirivu,
        sangamName: data.sangamMember ? data.sangamName : "",
        birthYear: Number(data.dob.slice(0, 4)),
      }))
  );
}

/** Whether `YYYY-MM-DD` is a real calendar date (rejects 2014-02-31). */
function isRealDate(value: string) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * The register and update APIs' check of a submitted form: the wizard's schema
 * for this tournament, so the server enforces exactly what the form does (the
 * minimum age included) even if the form is bypassed. On failure, the first
 * problem; `tooYoung` marks the minimum-age rule (an expected rejection).
 */
export function parseRegistrationSubmission(body: unknown, tournamentStartDate: Date) {
  const parsed = createRegistrationWizardSchema(tournamentStartDate).safeParse(body);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const issue = parsed.error.issues[0];
  return {
    ok: false as const,
    status: 400 as const,
    message: issue?.message ?? "Invalid input",
    path: issue?.path.map(String) ?? [],
    tooYoung: issue?.path[0] === "dob" && issue.message === minimumAgeMessage(tournamentStartDate),
  };
}

/**
 * The wizard's live form state, as react-hook-form/native inputs actually
 * produce it (e.g. `birthYear` is the raw text of the input, not yet the
 * number the schema turns it into). Kept distinct from the schema's parsed
 * output type below, which is what the submit handler receives after
 * validation runs.
 */
export type RegistrationWizardValues = {
  fullName: string;
  email: string;
  phone: string;
  /** YYYY-MM-DD, straight from the date input. */
  dob: string;
  gender: "male" | "female" | "other" | "";
  city: string;
  address: string;
  rating?: string;
  fideId?: string;
  fatherName: string;
  motherName: string;
  fatherGrandparents: string;
  motherGrandparents: string;
  native: string;
  kovil: string;
  pirivu: string;
  motherNative: string;
  motherKovil: string;
  motherPirivu: string;
  sangamMember: boolean;
  sangamName?: string;
  ageProofType: "aadhaar_masked" | "birth_certificate" | "school_id" | "";
  ageProofKey: string;
  passportPhotoKey: string;
  consentAccepted: boolean;
  guardianName?: string;
  guardianConsent: boolean;
};

/** The schema's parsed/coerced output: what the submit handler receives. */
export type RegistrationWizardOutput = z.infer<ReturnType<typeof createRegistrationWizardSchema>>;

export const REGISTRATION_STEPS = [
  "Player",
  "Category",
  "Family",
  "Community",
  "Documents",
  "Review & Pay",
] as const;

export const STEP_FIELDS: Record<number, (keyof RegistrationWizardValues)[]> = {
  0: ["fullName", "email", "phone", "dob", "gender", "city", "address"],
  1: ["rating", "fideId"],
  2: ["fatherName", "motherName", "fatherGrandparents", "motherGrandparents"],
  3: [
    "native",
    "kovil",
    "pirivu",
    "motherNative",
    "motherKovil",
    "motherPirivu",
    "sangamMember",
    "sangamName",
  ],
  4: [
    "ageProofType",
    "ageProofKey",
    "passportPhotoKey",
    "consentAccepted",
    "guardianName",
    "guardianConsent",
  ],
  5: [],
};
