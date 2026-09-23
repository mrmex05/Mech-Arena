import assert from "node:assert/strict";
import test from "node:test";
import { WEAPON_DEFINITIONS } from "../../../src/content/equipment.js";
import { rangeEffectiveness, validateRangeProfile } from "../../../src/combat/range.js";
import type { RangeProfile } from "../../../src/domain/weapon.js";

const byId = (id: string) => WEAPON_DEFINITIONS.find((weapon) => weapon.id === id)!;

test("all five provisional profiles preserve their exact points", () => {
  for (const weapon of WEAPON_DEFINITIONS) {
    validateRangeProfile(weapon.rangeProfile);
    for (const point of weapon.rangeProfile.points) {
      assert.equal(rangeEffectiveness(weapon.rangeProfile, point.distance), point.effectiveness);
    }
  }
  assert.equal(WEAPON_DEFINITIONS.length, 5);
});

test("range profile interpolates and holds endpoint values", () => {
  const profile = byId("srm-launcher").rangeProfile;
  assert.equal(rangeEffectiveness(profile, 4), 0.95);
  assert.equal(rangeEffectiveness(profile, 0), 0.9);
  assert.equal(rangeEffectiveness(profile, 40), 0.15);
  assert.equal(rangeEffectiveness(profile, 42), 0.15);
  assert.equal(rangeEffectiveness(profile, 42.000001), 0);
});

test("range profile rejects malformed content and queries", () => {
  const base: RangeProfile = { distanceScale: "world-units-v01", points: [{ distance: 0, effectiveness: 1 }, { distance: 2, effectiveness: 0.5 }], hardMaximum: 3 };
  for (const profile of [
    { ...base, points: [] },
    { ...base, points: [{ distance: 0, effectiveness: 1 }, { distance: 0, effectiveness: 0.5 }] },
    { ...base, points: [{ distance: 0, effectiveness: 1.1 }] },
    { ...base, points: [{ distance: Number.NaN, effectiveness: 1 }] },
    { ...base, hardMaximum: 1 },
    { ...base, hardMaximum: Number.POSITIVE_INFINITY },
  ] as RangeProfile[]) assert.throws(() => validateRangeProfile(profile));
  assert.throws(() => rangeEffectiveness(base, -1));
  assert.throws(() => rangeEffectiveness(base, Number.NaN));
});
