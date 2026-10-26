import { test } from "node:test";
import assert from "node:assert/strict";
import { createRegistrationWizardSchema, parseRegistrationSubmission } from "./registration-schema";
import { ageRangeLabel } from "./age-category";
import { KOVILS } from "./kovils";

// What the wizard sends end to end is tested in registration-payload.test.ts.

const k = KOVILS[0];
const valid = {
  fullName: "Test Player",
  email: "player@example.com",
  phone: "9876543210",
  dob: "2014-03-09",
  gender: "male",
  city: "Chennai",
  address: "1 Test Street",
  rating: "",
  fideId: "",
  fatherName: "Father Name",
  motherName: "Mother Name",
  fatherGrandparents: "Grand Parents",
  motherGrandparents: "Grand Parents",
  native: "Karaikudi",
  kovil: k.label,
  pirivu: k.pirivus[0],
  motherNative: "Devakottai",
  motherKovil: k.label,
  motherPirivu: k.pirivus[0],
  sangamMember: false,
  sangamName: "",
  ageProofType: "school_id",
  ageProofKey: "registrations/x/ageProof-1.jpg",
  passportPhotoKey: "registrations/x/passportPhoto-1.jpg",
  consentAccepted: true,
  guardianName: "Parent Name",
  guardianConsent: true,
};

test("date of birth: YYYY-MM-DD, a real date, a sensible year; birthYear is derived", () => {
  const parse = (dob: unknown) => createRegistrationWizardSchema().safeParse({ ...valid, dob });
  const ok = parse("2014-03-09");
  assert.ok(ok.success);
  assert.equal(ok.success && ok.data.birthYear, 2014);
  assert.ok(parse(" 2014-03-09 ").success);
  assert.ok(!parse("2014").success, "year alone is no longer enough");
  assert.ok(!parse("09-03-2014").success);
  assert.ok(!parse("2014-02-31").success, "not a real date");
  assert.ok(!parse("1800-01-01").success);
  assert.ok(!parse(`${new Date().getFullYear()}-01-01`).success, "younger than 3");
  assert.ok(!parse(null).success);
});

/** The field paths that failed, for one parse. */
function failedPaths(input: Record<string, unknown>) {
  const r = createRegistrationWizardSchema().safeParse({ ...valid, ...input });
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
}

test("grandparents' names are required on both sides, and checked", () => {
  assert.deepEqual(failedPaths({}), []);
  assert.deepEqual(failedPaths({ fatherGrandparents: "", motherGrandparents: "" }), [
    "fatherGrandparents",
    "motherGrandparents",
  ]);
  assert.deepEqual(failedPaths({ motherGrandparents: "  " }), ["motherGrandparents"]);
  assert.deepEqual(failedPaths({ fatherGrandparents: "Subbiah & Meenakshi" }), []);
  assert.deepEqual(failedPaths({ fatherGrandparents: "123" }), ["fatherGrandparents"]);
  const r = createRegistrationWizardSchema().safeParse({ ...valid, fatherGrandparents: "" });
  assert.equal(
    !r.success && r.error.issues[0].message,
    "Enter your father side grandparents' names"
  );
});

test("a Kovil without Pirivus needs none and saves NA; one with Pirivus needs one of its own", () => {
  const none = KOVILS.find((k) => k.pirivus.length === 0)!;
  const ok = createRegistrationWizardSchema().safeParse({
    ...valid,
    kovil: none.label,
    pirivu: "",
    motherKovil: none.label,
    motherPirivu: "anything left in the hidden field",
  });
  assert.ok(ok.success);
  assert.equal(ok.success && ok.data.pirivu, "NA");
  assert.equal(ok.success && ok.data.motherPirivu, "NA");

  // With Pirivus: missing or from another Kovil fails, for self and mother alike.
  assert.deepEqual(failedPaths({ pirivu: "" }), ["pirivu"]);
  assert.deepEqual(failedPaths({ motherPirivu: "" }), ["motherPirivu"]);
  assert.deepEqual(failedPaths({ pirivu: KOVILS[1].pirivus[0] }), ["pirivu"]);
  assert.deepEqual(failedPaths({ pirivu: "NA" }), ["pirivu"]);
  // Mixed: self from a Kovil without Pirivus, mother from one with.
  const mixed = createRegistrationWizardSchema().safeParse({
    ...valid,
    kovil: none.label,
    pirivu: "",
  });
  assert.ok(mixed.success);
  assert.equal(mixed.success && mixed.data.pirivu, "NA");
  assert.equal(mixed.success && mixed.data.motherPirivu, k.pirivus[0]);
});

test("Sangam name is required only when the Sangam box is ticked", () => {
  assert.deepEqual(failedPaths({ sangamMember: false, sangamName: "" }), []);
  assert.deepEqual(failedPaths({ sangamMember: true, sangamName: "" }), ["sangamName"]);
  assert.deepEqual(failedPaths({ sangamMember: true, sangamName: "x" }), ["sangamName"]);
  assert.deepEqual(failedPaths({ sangamMember: true, sangamName: "<script>" }), ["sangamName"]);
  const ok = createRegistrationWizardSchema().safeParse({
    ...valid,
    sangamMember: true,
    sangamName: "Chennai Nagarathar Sangam (South) 2",
  });
  assert.ok(ok.success);
  assert.equal(ok.success && ok.data.sangamName, "Chennai Nagarathar Sangam (South) 2");
  // Unticked: anything left over is dropped.
  const off = createRegistrationWizardSchema().safeParse({ ...valid, sangamName: "Leftover" });
  assert.equal(off.success && off.data.sangamName, "");
});

test("minimum age 5 in the tournament year: a 27 Dec 2026 tournament takes players born in 2021 or earlier", () => {
  const start = new Date("2026-12-27T00:00:00Z");
  const message =
    "Players must be at least 5 years old in the tournament year (born in 2021 or earlier).";
  const parse = (dob: string) => createRegistrationWizardSchema(start).safeParse({ ...valid, dob });

  // Age 5 (born 2021, even on 31 Dec) is accepted; age 4 (born 2022, even on 1 Jan) is not.
  assert.ok(parse("2021-12-31").success);
  assert.ok(parse("2021-01-01").success);
  const four = parse("2022-01-01");
  assert.ok(!four.success);
  assert.equal(!four.success && four.error.issues[0].path.join("."), "dob");
  assert.equal(!four.success && four.error.issues[0].message, message);
  // Much younger still gets the same clear message first.
  const two = parse("2024-06-01");
  assert.equal(!two.success && two.error.issues[0].message, message);
});

test("the server rejects an under-5 submission with the same message (status 400)", () => {
  const start = new Date("2026-12-27T00:00:00Z");
  const tooYoung = parseRegistrationSubmission({ ...valid, dob: "2022-03-15" }, start);
  assert.deepEqual(
    tooYoung.ok
      ? null
      : { status: tooYoung.status, tooYoung: tooYoung.tooYoung, path: tooYoung.path },
    { status: 400, tooYoung: true, path: ["dob"] }
  );
  assert.equal(
    !tooYoung.ok && tooYoung.message,
    "Players must be at least 5 years old in the tournament year (born in 2021 or earlier)."
  );
  const fine = parseRegistrationSubmission({ ...valid, dob: "2021-03-15" }, start);
  assert.ok(fine.ok);
  // Any other problem isn't flagged as the age rule.
  const other = parseRegistrationSubmission({ ...valid, phone: "123" }, start);
  assert.ok(!other.ok && !other.tooYoung);
});

test("age ranges start at the minimum age", () => {
  assert.equal(ageRangeLabel("under_11"), "5 to 10 years");
  assert.equal(ageRangeLabel("11_to_18"), "11 to 18 years");
  assert.equal(ageRangeLabel("above_19"), "19 years and above");
});
