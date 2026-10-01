import assert from "node:assert/strict";
import test from "node:test";
import { stepMatch } from "../../src/core/step-match.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { hashEventStream } from "../../src/events/event-serialization.js";
import type { WeaponInstance } from "../../src/domain/weapon.js";
import { activeMatch, groupId, placePair, suspendTargeting } from "../helpers/combat.js";

function directFixture() {
  const match = activeMatch("0123456789abcdef");
  suspendTargeting(match);
  const attacker = match.combatants[4]!; const target = match.combatants[0]!;
  placePair(attacker, target, 20);
  const initialDraws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "heavy-energy") }] });
  return { match, initialDraws };
}

function missileFixture() {
  const match = activeMatch("0000000000000003");
  suspendTargeting(match);
  const attacker = match.combatants[6]!; const target = match.combatants[0]!;
  placePair(attacker, target, 8);
  const group = attacker.weaponGroups.find((item) => item.id === groupId(attacker, "srms"))!;
  (attacker.equipment.find((item) => item.id === group.memberInstanceIds[1])! as WeaponInstance).readyTick = match.tick + 2;
  const initialDraws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id }] });
  while (match.attacks.some((attack) => attack.status === "IN_FLIGHT")) stepMatch(match);
  return { match, initialDraws };
}

test("direct scripted firing fixture repeats event/state/RNG identity", () => {
  const first = directFixture(); const second = directFixture();
  assert.deepEqual(first.match.attacks, second.match.attacks);
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 8);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "7907fbe6c2dc9067608ba9f14116d6458552139546ed72c522f40bfc53420e79");
  assert.equal(hashFinalState(first.match), "3443a51222b60a55b21f4b62d67fc27b37a0c99bbabcc2b9ae994e2e95d57f86");
});

test("missile scripted firing fixture repeats attack IDs, masks, event/state/RNG identity", () => {
  const first = missileFixture(); const second = missileFixture();
  assert.deepEqual(first.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })), second.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })));
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 13);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "f375414f9456d4137669f1cabac5a0911267384ecf6ab0478e04f268471a8889");
  assert.equal(hashFinalState(first.match), "8251345dde319b76d925bcc4ed74b02cd82a75ee0115827e000e9afa50a5e15d");
});
