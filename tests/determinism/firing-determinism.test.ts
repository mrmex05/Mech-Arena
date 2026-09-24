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
  assert.equal(hashEventStream(first.match.events), "a9c782fe6377911b2080a557dab054f88fb8a9ff44caec6a12e97edec7661e8d");
  assert.equal(hashFinalState(first.match), "3c91b05795f4e6239afe888b10133c9406f4e49384830ee9c1098a3e352cf5cf");
});

test("missile scripted firing fixture repeats attack IDs, masks, event/state/RNG identity", () => {
  const first = missileFixture(); const second = missileFixture();
  assert.deepEqual(first.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })), second.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })));
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 13);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "0b3770e635598d349aa002aead4d4e1110f0c48fff921947df813bc415971a10");
  assert.equal(hashFinalState(first.match), "27bfd0d9584e8527218b85e16505f58bc4e865aaaa34d1f9b56197083de9469b");
});
