import assert from "node:assert/strict";
import test from "node:test";
import { stepMatch } from "../../src/core/step-match.js";
import type { WeaponInstance } from "../../src/domain/weapon.js";
import { activeMatch, groupId, placePair } from "../helpers/combat.js";

test("committed physical weapons receive independent cooldowns and heat", () => {
  const match = activeMatch(); const attacker = match.combatants[0]!; const target = match.combatants[1]!;
  placePair(attacker, target, 15);
  const group = attacker.weaponGroups[0]!;
  const held = attacker.equipment.find((item) => item.id === group.memberInstanceIds[0])! as WeaponInstance;
  held.readyTick = match.tick + 2;
  const launchTick = match.tick + 1;
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id }] });
  assert.equal(match.tick, launchTick);
  const fired = attacker.equipment.filter((item) => item.id !== held.id) as WeaponInstance[];
  assert.ok(fired.every((weapon) => weapon.readyTick === launchTick + 120));
  assert.equal(held.readyTick, launchTick + 1);
  assert.equal(attacker.heat.current, 24);
  assert.equal(match.attacks.length, 3);
  assert.equal(match.rngDrawCount, 10);
  const draws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: group.id }] });
  assert.equal(match.rngDrawCount, draws + 1);
  assert.equal(held.readyTick, match.tick + 120);
});

test("two opposing requests gather before stable commit and both launch without damage", () => {
  const match = activeMatch(); const first = match.combatants[0]!; const second = match.combatants[1]!;
  placePair(first, second, 15);
  const armor = match.combatants.map((item) => item.armor); const structure = match.combatants.map((item) => item.structure);
  stepMatch(match, { firingRequests: [
    { attackerId: second.id, targetId: first.id, weaponGroupId: groupId(second, "lasers") },
    { attackerId: first.id, targetId: second.id, weaponGroupId: groupId(first, "lasers") },
  ] });
  assert.equal(match.attacks.length, 8);
  assert.deepEqual(match.events.filter((event) => event.type === "WEAPON_GROUP_FIRED").slice(-2).map((event) => (event.payload as { attackerId: string }).attackerId), [first.id, second.id]);
  assert.deepEqual(match.combatants.map((item) => item.armor), armor);
  assert.deepEqual(match.combatants.map((item) => item.structure), structure);
  assert.ok(match.combatants.every((item) => item.lifecycle === "ACTIVE"));
  assert.ok(match.combatants.every((item) => item.placement === undefined));
  assert.equal(match.telemetry.winnerId, undefined);
});

test("instant attacks resolve on launch while projectile attacks resolve exactly when due", () => {
  const match = activeMatch(); const heavy = match.combatants[4]!; const target = match.combatants[0]!;
  placePair(heavy, target, 20);
  stepMatch(match, { firingRequests: [{ attackerId: heavy.id, targetId: target.id, weaponGroupId: groupId(heavy, "heavy-energy") }] });
  const instant = match.attacks.at(-1)!;
  assert.equal(instant.resolutionTick, instant.launchTick);
  assert.equal(instant.status, "RESOLVED");

  const medium = match.combatants[2]!; placePair(medium, target, 18);
  const draws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: medium.id, targetId: target.id, weaponGroupId: groupId(medium, "autocannons") }] });
  const projectileAttack = match.attacks.find((attack) => attack.attackerId === medium.id)!;
  assert.equal(projectileAttack.resolutionTick, projectileAttack.launchTick + 18);
  assert.equal(projectileAttack.status, "IN_FLIGHT");
  const afterLaunch = match.rngDrawCount;
  assert.equal(afterLaunch - draws, 2);
  while (match.tick < projectileAttack.resolutionTick - 1) stepMatch(match);
  assert.equal(projectileAttack.status, "IN_FLIGHT");
  assert.equal(match.rngDrawCount, afterLaunch);
  medium.lifecycle = "DEPLOYED";
  stepMatch(match);
  assert.equal(projectileAttack.status, "RESOLVED");
  assert.equal(match.rngDrawCount, afterLaunch);
});

test("projectile travel has a minimum of one tick", () => {
  const match = activeMatch(); const attacker = match.combatants[2]!; const target = match.combatants[0]!;
  placePair(attacker, target, 0.01);
  stepMatch(match, { firingRequests: [{ attackerId: attacker.id, targetId: target.id, weaponGroupId: groupId(attacker, "autocannons") }] });
  assert.ok(match.attacks.filter((attack) => attack.attackerId === attacker.id).every((attack) => attack.resolutionTick === attack.launchTick + 1));
});
