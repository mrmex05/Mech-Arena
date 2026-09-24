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
  assert.equal(hashEventStream(first.match.events), "f3c3553cc6f4ccca0799cbb90b27536d4ac871ab96858e1eb162b217fe265daf");
  assert.equal(hashFinalState(first.match), "c1288798e47547937a9a16f58ad7f0b135b33b49f1da8641080410a4d84a4872");
});

test("missile scripted firing fixture repeats attack IDs, masks, event/state/RNG identity", () => {
  const first = missileFixture(); const second = missileFixture();
  assert.deepEqual(first.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })), second.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })));
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 13);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "55b94f8b1a13c82a41ce7900bd7c5978f6b18975b8cad385ef456f81e677bfe8");
  assert.equal(hashFinalState(first.match), "de97b112822d791aa1d2b4fff7ad942099f91ed86715c52a603987ba0eca817f");
});
