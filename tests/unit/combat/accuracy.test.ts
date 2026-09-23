import assert from "node:assert/strict";
import test from "node:test";
import { calculateAccuracy, meetsMinimumFiringChance, movementPenalty } from "../../../src/combat/accuracy.js";
import { ACCURACY_RULES } from "../../../src/content/combat-rules.js";
import { WEAPON_DEFINITIONS } from "../../../src/content/equipment.js";

const laser = WEAPON_DEFINITIONS.find((weapon) => weapon.id === "medium-laser")!;

test("movement penalties interpolate actual world speed and clamp above final point", () => {
  assert.equal(movementPenalty(ACCURACY_RULES.targetMovementPenalty, 0), 0);
  assert.equal(movementPenalty(ACCURACY_RULES.targetMovementPenalty, 1.875), 0.03);
  assert.equal(movementPenalty(ACCURACY_RULES.targetMovementPenalty, 2.8125), 0.05);
  assert.equal(movementPenalty(ACCURACY_RULES.targetMovementPenalty, 99), 0.18);
  assert.equal(movementPenalty(ACCURACY_RULES.shooterMovementPenalty, 99), 0.07);
  assert.ok(movementPenalty(ACCURACY_RULES.targetMovementPenalty, 5.625) > movementPenalty(ACCURACY_RULES.shooterMovementPenalty, 5.625));
  assert.throws(() => movementPenalty(ACCURACY_RULES.targetMovementPenalty, -1));
  assert.throws(() => movementPenalty(ACCURACY_RULES.targetMovementPenalty, Number.NaN));
});

test("accuracy reports stationary and moving calculation components", () => {
  const stationary = calculateAccuracy({ weaponBaseAccuracy: laser.baseAccuracy, rangeProfile: laser.rangeProfile, distance: 15, targetSpeed: 0, shooterSpeed: 0, rules: ACCURACY_RULES });
  assert.deepEqual(stationary, { baseAccuracy: 0.85, rangeEffectiveness: 1, rangedBase: 0.85, targetMovementPenalty: 0, shooterMovementPenalty: 0, pilotModifier: 0, rawChance: 0.85, finalChance: 0.85 });
  const targetMoving = calculateAccuracy({ weaponBaseAccuracy: 0.85, rangeProfile: laser.rangeProfile, distance: 15, targetSpeed: 7.5, shooterSpeed: 0, rules: ACCURACY_RULES });
  const shooterMoving = calculateAccuracy({ weaponBaseAccuracy: 0.85, rangeProfile: laser.rangeProfile, distance: 15, targetSpeed: 0, shooterSpeed: 7.5, rules: ACCURACY_RULES });
  const both = calculateAccuracy({ weaponBaseAccuracy: 0.85, rangeProfile: laser.rangeProfile, distance: 15, targetSpeed: 7.5, shooterSpeed: 7.5, rules: ACCURACY_RULES });
  assert.ok(targetMoving.finalChance < shooterMoving.finalChance);
  assert.ok(Math.abs(both.finalChance - 0.6) < 1e-12);
});

test("accuracy handles poor range, hard maximum, and clamps", () => {
  assert.equal(calculateAccuracy({ weaponBaseAccuracy: 0.85, rangeProfile: laser.rangeProfile, distance: 73, targetSpeed: 0, shooterSpeed: 0, rules: ACCURACY_RULES }).finalChance, 0);
  assert.equal(calculateAccuracy({ weaponBaseAccuracy: 1, rangeProfile: { distanceScale: "world-units-v01", points: [{ distance: 0, effectiveness: 1 }] }, distance: 0, targetSpeed: 0, shooterSpeed: 0, rules: ACCURACY_RULES }).finalChance, 0.95);
  assert.equal(calculateAccuracy({ weaponBaseAccuracy: 0.1, rangeProfile: laser.rangeProfile, distance: 0, targetSpeed: 7.5, shooterSpeed: 7.5, rules: ACCURACY_RULES }).finalChance, 0);
});

test("minimum fire chance includes the exact boundary", () => {
  assert.equal(meetsMinimumFiringChance(0.3, ACCURACY_RULES.minimumFiringChance), true);
  assert.equal(meetsMinimumFiringChance(0.299999, ACCURACY_RULES.minimumFiringChance), false);
  assert.equal(meetsMinimumFiringChance(0.300001, ACCURACY_RULES.minimumFiringChance), true);
});
