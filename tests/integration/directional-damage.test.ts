import assert from "node:assert/strict";
import test from "node:test";
import { advanceAndResolveAttacks } from "../../src/combat/attacks.js";
import { applyResolvedHitDamage } from "../../src/combat/damage.js";
import type { AttackState } from "../../src/domain/attack.js";
import { asId } from "../../src/domain/ids.js";
import type { MatchState } from "../../src/domain/match.js";
import { activeMatch, setArmor } from "../helpers/combat.js";

function hit(match: MatchState, origin: { x: number; y: number }, damage: number, suffix: string, due = match.tick): AttackState {
  const attacker = match.combatants[0]!, target = match.combatants[1]!;
  target.position = { x: 0, y: 0 }; target.facingRadians = 0;
  return {
    id: asId<"AttackId">(`attack:${suffix}`), attackerId: attacker.id, targetId: target.id,
    weaponInstanceId: attacker.equipment[0]!.id, weaponGroupId: attacker.weaponGroups[0]!.id,
    launchTick: match.tick, resolutionTick: due, attackMode: due === match.tick ? "INSTANT" : "PROJECTILE",
    origin, targetPositionAtLaunch: { x: 0, y: 0 }, rangeAtLaunch: Math.hypot(origin.x, origin.y),
    shooterSpeedAtLaunch: 0, targetSpeedAtLaunch: 0, rangeEffectiveness: 1, finalHitChance: 1,
    hitRoll: 0, result: "HIT", potentialDamage: damage, status: "IN_FLIGHT",
  };
}

test("directional hits isolate armor sections and preserve fractional overflow", () => {
  const cases = [
    ["FRONT", { x: 10, y: 0 }], ["LEFT", { x: 0, y: 10 }],
    ["RIGHT", { x: 0, y: -10 }], ["REAR", { x: -10, y: 0 }],
  ] as const;
  for (const [facing, origin] of cases) {
    const match = activeMatch(); const target = match.combatants[1]!;
    target.position = { x: 0, y: 0 }; target.facingRadians = 0;
    target.armorSections = { FRONT: 5, RIGHT: 5, REAR: 5, LEFT: 5 }; target.structure = 10;
    const draws = match.rngDrawCount;
    const result = applyResolvedHitDamage(match, hit(match, origin, 7.5, facing));
    assert.ok(result);
    assert.equal(target.armorSections[facing], 0);
    for (const other of ["FRONT", "RIGHT", "REAR", "LEFT"] as const) if (other !== facing) assert.equal(target.armorSections[other], 5);
    assert.equal(target.structure, 7.5);
    assert.equal(match.rngDrawCount, draws);
  }
});

test("depleted facing penetrates shared structure and lethal damage uses existing KO path once", () => {
  const match = activeMatch(); const target = match.combatants[1]!;
  target.position = { x: 0, y: 0 }; target.facingRadians = 0; setArmor(target, 0); target.structure = 2;
  applyResolvedHitDamage(match, hit(match, { x: -10, y: 0 }, 5, "lethal"));
  assert.equal(target.structure, 0); assert.equal(target.lifecycle, "DESTROYED");
  assert.equal(match.combatants[0]!.kos, 1);
  assert.equal(match.events.filter((event) => event.type === "ARMOR_DAMAGED").length, 0);
  assert.equal(match.events.filter((event) => event.type === "STRUCTURE_DAMAGED").length, 1);
  assert.equal((match.events.find((event) => event.type === "MECH_DESTROYED")!.payload as any).lethalFacing, "REAR");
});

test("projectile classifies at impact orientation while instant hit resolves current orientation", () => {
  const projectileMatch = activeMatch(); const projectileTarget = projectileMatch.combatants[1]!;
  projectileTarget.position = { x: 0, y: 0 }; projectileTarget.facingRadians = 0;
  projectileTarget.armorSections = { FRONT: 10, RIGHT: 10, REAR: 10, LEFT: 10 };
  const projectile = hit(projectileMatch, { x: 10, y: 0 }, 3, "delayed", projectileMatch.tick + 1);
  projectileMatch.attacks.push(projectile); projectileTarget.facingRadians = Math.PI;
  const draws = projectileMatch.rngDrawCount; projectileMatch.tick += 1; advanceAndResolveAttacks(projectileMatch);
  assert.equal(projectileTarget.armorSections.REAR, 7); assert.equal(projectileTarget.armorSections.FRONT, 10);
  assert.equal(projectileMatch.rngDrawCount, draws);

  const instantMatch = activeMatch(); const instantTarget = instantMatch.combatants[1]!;
  instantTarget.position = { x: 0, y: 0 }; instantTarget.facingRadians = 0;
  instantTarget.armorSections = { FRONT: 10, RIGHT: 10, REAR: 10, LEFT: 10 };
  instantMatch.attacks.push(hit(instantMatch, { x: 10, y: 0 }, 3, "instant")); advanceAndResolveAttacks(instantMatch);
  assert.equal(instantTarget.armorSections.FRONT, 7);
});

test("same-tick attacks from different directions damage deterministic independent sections", () => {
  const match = activeMatch(); const target = match.combatants[1]!;
  target.position = { x: 0, y: 0 }; target.facingRadians = 0;
  target.armorSections = { FRONT: 10, RIGHT: 10, REAR: 10, LEFT: 10 };
  match.attacks.push(hit(match, { x: 10, y: 0 }, 4, "a"), hit(match, { x: -10, y: 0 }, 6, "b"));
  advanceAndResolveAttacks(match);
  assert.deepEqual(target.armorSections, { FRONT: 6, RIGHT: 10, REAR: 4, LEFT: 10 });
  assert.deepEqual(match.events.filter((event) => event.type === "ARMOR_DAMAGED").map((event) => (event.payload as any).facing), ["FRONT", "REAR"]);
});

test("rear armor reaches structure sooner than equal repeated front attacks", () => {
  const frontMatch = activeMatch(), rearMatch = activeMatch();
  for (const match of [frontMatch, rearMatch]) { const target=match.combatants[1]!; target.position={x:0,y:0}; target.facingRadians=0; target.armorSections={FRONT:40,RIGHT:20,REAR:20,LEFT:20}; target.structure=30; }
  for (let i=0;i<3;i++) applyResolvedHitDamage(frontMatch,hit(frontMatch,{x:10,y:0},10,`f${i}`));
  for (let i=0;i<3;i++) applyResolvedHitDamage(rearMatch,hit(rearMatch,{x:-10,y:0},10,`r${i}`));
  assert.equal(frontMatch.combatants[1]!.structure,30); assert.equal(frontMatch.combatants[1]!.armorSections.REAR,20);
  assert.equal(rearMatch.combatants[1]!.structure,20); assert.equal(rearMatch.combatants[1]!.armorSections.FRONT,40);
});
