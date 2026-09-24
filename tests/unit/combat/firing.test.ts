import assert from "node:assert/strict";
import test from "node:test";
import { evaluateWeaponGroup, gatherFiringIntents, isWeaponReady } from "../../../src/combat/firing.js";
import { asId } from "../../../src/domain/ids.js";
import type { WeaponInstance } from "../../../src/domain/weapon.js";
import { activeMatch, groupId, placePair } from "../../helpers/combat.js";

test("weapon readiness uses readyTick inclusively", () => {
  const weapon: WeaponInstance = { id: asId<"EquipmentInstanceId">("weapon"), definitionId: asId<"EquipmentDefinitionId">("definition"), operational: true, readyTick: 10 };
  assert.equal(isWeaponReady(weapon, 9), false);
  assert.equal(isWeaponReady(weapon, 10), true);
  assert.equal(isWeaponReady({ ...weapon, operational: false }, 10), false);
});

test("group evaluation is pure and supports partial member readiness", () => {
  const match = activeMatch();
  const attacker = match.combatants[0]!;
  const target = match.combatants[1]!;
  placePair(attacker, target, 15);
  const group = attacker.weaponGroups[0]!;
  const first = attacker.equipment.find((item) => item.id === group.memberInstanceIds[0])! as WeaponInstance;
  first.readyTick = match.tick + 1;
  const draws = match.rngDrawCount;
  const beforeHeat = attacker.heat.current;
  const result = evaluateWeaponGroup(match, { attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id });
  assert.equal(result.accepted, true);
  assert.equal(result.members.filter((member) => member.eligible).length, 3);
  assert.equal(result.members.find((member) => member.weaponInstanceId === first.id)?.reason, "ON_COOLDOWN");
  assert.equal(attacker.heat.current, beforeHeat);
  assert.equal(first.readyTick, match.tick + 1);
  assert.equal(match.rngDrawCount, draws);
});

test("evaluation rejects invalid lifecycle, operation, LOS, range, accuracy, and heat", () => {
  const match = activeMatch();
  const attacker = match.combatants[0]!;
  const target = match.combatants[1]!;
  const group = attacker.weaponGroups[0]!;
  const request = { attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id };
  placePair(attacker, target, 15);
  assert.equal(evaluateWeaponGroup(match, { ...request, attackerId: asId<"CombatantId">("missing") }).reason, "INVALID_ATTACKER");
  assert.equal(evaluateWeaponGroup(match, { ...request, targetId: asId<"CombatantId">("missing") }).reason, "INVALID_TARGET");
  attacker.lifecycle = "DEPLOYED";
  assert.equal(evaluateWeaponGroup(match, request).reason, "ATTACKER_NOT_ACTIVE");
  attacker.lifecycle = "ACTIVE";
  target.lifecycle = "DEPLOYED";
  assert.equal(evaluateWeaponGroup(match, request).reason, "TARGET_NOT_ACTIVE");
  target.lifecycle = "ACTIVE";
  for (const item of attacker.equipment) item.operational = false;
  assert.equal(evaluateWeaponGroup(match, request).reason, "NO_ELIGIBLE_WEAPONS");
  for (const item of attacker.equipment) item.operational = true;
  attacker.position = { x: -15, y: 0 }; target.position = { x: 15, y: 0 };
  assert.equal(evaluateWeaponGroup(match, request).reason, "BLOCKED_LOS");
  placePair(attacker, target, 73);
  assert.equal(evaluateWeaponGroup(match, request).reason, "NO_ELIGIBLE_WEAPONS");
  placePair(attacker, target, 65);
  assert.equal(evaluateWeaponGroup(match, request).members[0]?.reason, "BELOW_MINIMUM_HIT_CHANCE");
  placePair(attacker, target, 15);
  attacker.heat.current = attacker.heat.capacity - 1;
  attacker.heat.state = "HOT";
  assert.equal(evaluateWeaponGroup(match, request).reason, "THERMALLY_ILLEGAL");
});

test("gathering rejected requests consumes no RNG and creates no cooldown", () => {
  const match = activeMatch();
  const attacker = match.combatants[0]!; const target = match.combatants[1]!;
  attacker.position = { x: -15, y: 0 }; target.position = { x: 15, y: 0 };
  const readyTicks = attacker.equipment.map((item) => (item as WeaponInstance).readyTick);
  const draws = match.rngDrawCount;
  assert.deepEqual(gatherFiringIntents(match, [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "lasers") }]), []);
  assert.deepEqual(attacker.equipment.map((item) => (item as WeaponInstance).readyTick), readyTicks);
  assert.equal(match.rngDrawCount, draws);
});

test("gathered intents are deeply immutable and reserve same-tick heat", () => {
  const match = activeMatch(); const attacker = match.combatants[2]!; const target = match.combatants[0]!;
  placePair(attacker, target, 18);
  attacker.heat.current = 45;
  attacker.heat.state = "HOT";
  const intents = gatherFiringIntents(match, [
    { attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "lasers") },
    { attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "autocannons") },
  ]);
  assert.equal(intents.length, 1);
  assert.equal(intents[0]!.weaponGroupId, groupId(attacker, "autocannons"));
  assert.equal(Object.isFrozen(intents[0]), true);
  assert.equal(Object.isFrozen(intents[0]!.weapons), true);
  assert.equal(Object.isFrozen(intents[0]!.weapons[0]!.accuracy), true);
});
