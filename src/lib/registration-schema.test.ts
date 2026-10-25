import { test } from "node:test";
import assert from "node:assert/strict";
import { createRegistrationWizardSchema } from "./registration-schema";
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
  sangamRelativeName: "",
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

test("grandparents' names are optional, but checked when filled in", () => {
  const parse = (fatherGrandparents: string, motherGrandparents: string) =>
    createRegistrationWizardSchema().safeParse({
      ...valid,
      fatherGrandparents,
      motherGrandparents,
    });
  assert.ok(parse("", "").success);
  assert.ok(parse("Subbiah and Meenakshi", "").success);
  assert.ok(!parse("123", "").success);
});
