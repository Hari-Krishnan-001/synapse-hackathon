import test from "node:test";
import assert from "node:assert/strict";
import {
  MIN_TEAM_SIZE,
  MAX_TEAM_SIZE,
  REGISTRATION_FEE_PER_PERSON,
  registrationFee,
} from "./registrationConfig.js";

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
