import assert from "node:assert/strict";
import test from "node:test";
import { calculateDamageApplication } from "../../../src/combat/damage.js";

test("damage removes armor before structure and preserves exact overflow", () => {
  assert.deepEqual(calculateDamageApplication(10, 20, 4), {
    armorBefore: 10, armorAfter: 6, structureBefore: 20, structureAfter: 20,
    incomingDamage: 4, armorDamage: 4, structureDamage: 0, actualDamage: 4,
    armorOverflow: 0, overkill: 0, destroyed: false,
  });
  assert.deepEqual(calculateDamageApplication(3, 10, 8), {
    armorBefore: 3, armorAfter: 0, structureBefore: 10, structureAfter: 5,
    incomingDamage: 8, armorDamage: 3, structureDamage: 5, actualDamage: 8,
    armorOverflow: 5, overkill: 0, destroyed: false,
  });
});

test("exact depletion destroys and overkill is excluded from actual damage", () => {
  const exactArmor = calculateDamageApplication(4, 6, 4);
  assert.equal(exactArmor.armorAfter, 0);
  assert.equal(exactArmor.structureAfter, 6);
  assert.equal(exactArmor.destroyed, false);
  assert.deepEqual(calculateDamageApplication(0, 2, 10), {
    armorBefore: 0, armorAfter: 0, structureBefore: 2, structureAfter: 0,
    incomingDamage: 10, armorDamage: 0, structureDamage: 2, actualDamage: 2,
    armorOverflow: 10, overkill: 8, destroyed: true,
  });
});

test("fractional missile damage is neither rounded nor redistributed", () => {
  let armor = 0;
  let structure = 15;
  for (let ordinal = 1; ordinal <= 3; ordinal += 1) {
    const result = calculateDamageApplication(armor, structure, 16 / 6);
    armor = result.armorAfter;
    structure = result.structureAfter;
  }
  assert.equal(structure, 7.000000000000002);
});

test("damage calculation rejects malformed values", () => {
  assert.throws(() => calculateDamageApplication(-1, 1, 1));
  assert.throws(() => calculateDamageApplication(1, Number.NaN, 1));
  assert.throws(() => calculateDamageApplication(1, 1, Number.POSITIVE_INFINITY));
});
