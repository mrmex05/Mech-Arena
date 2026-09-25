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
  assert.equal(hashEventStream(first.match.events), "bd69c7d5acecfbead0bfcad036c264c1835a7f1ece5f97affeb4fcfb3bb6724c");
  assert.equal(hashFinalState(first.match), "2b0ebc952f39e0bc2bb60f0e0584f9eb7a57750836c65b9e7587a25025de9d2e");
});

test("missile scripted firing fixture repeats attack IDs, masks, event/state/RNG identity", () => {
  const first = missileFixture(); const second = missileFixture();
  assert.deepEqual(first.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })), second.match.attacks.map((attack) => ({ id: attack.id, roll: attack.hitRoll, result: attack.result })));
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 13);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "ab96467a1f17c070ba528bb65db07c41d8228bc9da5ef5ae8985e6a9090a616e");
  assert.equal(hashFinalState(first.match), "a60189dc409a87e55a1925ccfb2f7ce9cf757e949f1dfc3dc88ea641bd627622");
});
