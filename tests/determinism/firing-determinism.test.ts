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
  assert.equal(hashEventStream(first.match.events), "b2efba8897adc18cdee479bc3202163baeb26562ddd0cdddb6561d8b2b086ae8");
  assert.equal(hashFinalState(first.match), "d6a0953d04a742bca4bac1e0efe9f9224ff8bf1fd3f33bf34abcadf61e86eb98");
});

test("missile scripted firing fixture repeats attack IDs, masks, event/state/RNG identity", () => {
  const first = missileFixture(); const second = missileFixture();
  assert.deepEqual(first.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })), second.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })));
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 13);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "cabae4eec8f0a914d5a98b9058710693eacf32dbbe83faace34ce207d3256455");
  assert.equal(hashFinalState(first.match), "6de8e9e6497f045eb4654850f1587d6d5cd8d8b21091d18c2a4bc0da1a7e5db9");
});
