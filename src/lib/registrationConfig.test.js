import test from "node:test";
import assert from "node:assert/strict";
import {
  MIN_TEAM_SIZE,
  MAX_TEAM_SIZE,
  REGISTRATION_FEE_PER_PERSON,
  registrationFee,
} from "./registrationConfig.js";
import { validateRegistrationRules } from "../../supabase/functions/_shared/registrationValidation.js";

const emailsFor = (count) => Array.from({ length: count }, (_, index) => `person${index + 1}@example.com`);

test("registration fee uses actual participant count", () => {
  assert.equal(registrationFee(4), 1600);
  assert.equal(registrationFee(5), 2000);
});

test("registration fee rejects invalid team sizes", () => {
  for (const count of [3, 6, 4.5, "4", null]) {
    assert.throws(() => registrationFee(count), RangeError);
  }
});

test("registration limits and per-person fee stay explicit", () => {
  assert.equal(MIN_TEAM_SIZE, 4);
  assert.equal(MAX_TEAM_SIZE, 5);
  assert.equal(REGISTRATION_FEE_PER_PERSON, 400);
});

test("Edge Function shared rules accept valid team sizes and amounts", () => {
  assert.equal(validateRegistrationRules({ participantCount: 4, paymentAmount: 1600, emails: emailsFor(4) }), null);
  assert.equal(validateRegistrationRules({ participantCount: 5, paymentAmount: 2000, emails: emailsFor(5) }), null);
});

test("Edge Function shared rules reject invalid participant counts and mismatched amounts", () => {
  for (const [participantCount, paymentAmount] of [
    [3, 1200], [4, 2000], [5, 1600], [6, 2400],
  ]) {
    assert.notEqual(validateRegistrationRules({
      participantCount,
      paymentAmount,
      emails: emailsFor(participantCount),
    }), null);
  }
});

test("Edge Function shared rules accept unique emails with capital letters after normalization", () => {
  const mixedCaseEmails = emailsFor(4);
  mixedCaseEmails[0] = "Leader@Example.com";
  assert.equal(validateRegistrationRules({
    participantCount: 4,
    paymentAmount: 1600,
    emails: mixedCaseEmails,
  }), null);
});

test("Edge Function shared rules reject duplicate emails after case normalization", () => {
  const duplicateEmails = ["Leader@example.com", "member@example.com", "MEMBER@example.com", "fourth@example.com"];
  assert.match(validateRegistrationRules({
    participantCount: 4,
    paymentAmount: 1600,
    emails: duplicateEmails,
  }), /different email/i);
});
