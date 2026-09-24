import assert from "node:assert/strict";
import test from "node:test";
import { stepMatch } from "../../src/core/step-match.js";
import type { WeaponInstance } from "../../src/domain/weapon.js";
import { activeMatch, groupId, placePair } from "../helpers/combat.js";

const cases = [
  { seed: "0000000000000d5e", expectedHits: 0 },
  { seed: "0000000000000003", expectedHits: 3 },
  { seed: "0000000000000008", expectedHits: 6 },
] as const;

for (const fixture of cases) {
  test(`SRM six-missile volley deterministically produces ${fixture.expectedHits} hits for ${fixture.seed}`, () => {
    const match = activeMatch(fixture.seed);
    const attacker = match.combatants[6]!;
    const target = match.combatants[0]!;
    placePair(attacker, target, 8);
    const group = attacker.weaponGroups.find((item) => item.id === groupId(attacker, "srms"))!;
    const second = attacker.equipment.find((item) => item.id === group.memberInstanceIds[1])! as WeaponInstance;
    second.readyTick = match.tick + 2;
    const draws = match.rngDrawCount;
    stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id }] });
    const attacks = match.attacks.filter((attack) => attack.attackerId === attacker.id);
    assert.equal(attacks.length, 6);
    assert.deepEqual(attacks.map((attack) => attack.missileOrdinal), [1, 2, 3, 4, 5, 6]);
    assert.equal(attacks.filter((attack) => attack.result === "HIT").length, fixture.expectedHits);
    assert.ok(Math.abs(attacks.reduce((total, attack) => total + attack.potentialDamage, 0) - 16) < 1e-12);
    assert.equal(match.rngDrawCount - draws, 6);
    const mask = attacks.map((attack) => attack.result === "HIT");

    const repeated = activeMatch(fixture.seed);
    const repeatedAttacker = repeated.combatants[6]!;
    const repeatedTarget = repeated.combatants[0]!;
    placePair(repeatedAttacker, repeatedTarget, 8);
    const repeatedGroup = repeatedAttacker.weaponGroups.find((item) => item.id === groupId(repeatedAttacker, "srms"))!;
    (repeatedAttacker.equipment.find((item) => item.id === repeatedGroup.memberInstanceIds[1])! as WeaponInstance).readyTick = repeated.tick + 2;
    stepMatch(repeated, { firingRequests: [{ attackerId: repeatedAttacker.id, targetId: repeatedTarget.id, weaponGroupId: repeatedGroup.id }] });
    assert.deepEqual(repeated.attacks.filter((attack) => attack.attackerId === repeatedAttacker.id).map((attack) => attack.result === "HIT"), mask);
  });
}

test("one direct physical weapon consumes exactly one launch roll", () => {
  const match = activeMatch(); const attacker = match.combatants[4]!; const target = match.combatants[0]!;
  placePair(attacker, target, 20);
  const draws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "heavy-energy") }] });
  assert.equal(match.rngDrawCount - draws, 1);
  assert.equal(match.attacks.filter((attack) => attack.attackerId === attacker.id).length, 1);
});
