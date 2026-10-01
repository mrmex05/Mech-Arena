import assert from "node:assert/strict";
import test from "node:test";
import { stepMatch } from "../../src/core/step-match.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { hashEventStream } from "../../src/events/event-serialization.js";
import { asId } from "../../src/domain/ids.js";
import type { AttackState } from "../../src/domain/attack.js";
import { MatchPhase, type MatchState } from "../../src/domain/match.js";
import { activeMatch, armorTotal, groupId, placePair, setArmor, suspendTargeting } from "../helpers/combat.js";

function queuedHit(match: MatchState, attackerIndex: number, targetIndex: number, damage: number, suffix: string, resolveAfter = 1, result: "HIT" | "MISS" = "HIT"): AttackState {
  const attacker = match.combatants[attackerIndex]!;
  const target = match.combatants[targetIndex]!;
  const attack: AttackState = {
    id: asId<"AttackId">(`attack:${String(match.tick + 1).padStart(8, "0")}:${suffix}:01`),
    attackerId: attacker.id,
    targetId: target.id,
    weaponInstanceId: attacker.equipment[0]!.id,
    weaponGroupId: attacker.weaponGroups[0]!.id,
    launchTick: match.tick,
    resolutionTick: match.tick + resolveAfter,
    attackMode: "PROJECTILE",
    origin: { ...attacker.position! },
    targetPositionAtLaunch: { ...target.position! },
    rangeAtLaunch: 10,
    shooterSpeedAtLaunch: 0,
    targetSpeedAtLaunch: 0,
    rangeEffectiveness: 1,
    finalHitChance: 1,
    hitRoll: result === "HIT" ? 0 : 1,
    result,
    potentialDamage: damage,
    status: "IN_FLIGHT",
  };
  match.attacks.push(attack);
  return attack;
}

function preEliminate(match: MatchState, indexes: readonly number[]): void {
  indexes.forEach((index, ordinal) => {
    const combatant = match.combatants[index]!;
    combatant.lifecycle = "DESTROYED";
    setArmor(combatant, 0);
    combatant.structure = 0;
    combatant.destructionTick = match.tick - indexes.length + ordinal;
    combatant.destructionEventSequence = ordinal;
    combatant.simultaneousEliminationGroupId = `prior:${ordinal}`;
    combatant.placement = match.combatants.length - ordinal;
  });
}

test("lethal hit emits ordered damage facts, clamps overkill, credits one KO, and finishes", () => {
  const match = activeMatch();
  preEliminate(match, [2, 3, 4, 5, 6, 7]);
  const target = match.combatants[1]!;
  setArmor(target, 3); target.structure = 5;
  queuedHit(match, 0, 1, 10, "lethal");
  const draws = match.rngDrawCount;
  stepMatch(match);
  assert.equal(armorTotal(target), 0);
  assert.equal(target.structure, 0);
  assert.equal(target.lifecycle, "DESTROYED");
  assert.equal(match.combatants[0]!.kos, 1);
  assert.equal(match.damageContributions[0]!.actualDamage, 8);
  assert.equal(match.damageContributions[0]!.armorDamage, 3);
  assert.equal(match.damageContributions[0]!.structureDamage, 5);
  assert.equal(match.rngDrawCount, draws);
  assert.equal(match.phase, MatchPhase.FINISHED);
  assert.equal(match.telemetry.winnerId, match.combatants[0]!.id);
  assert.equal(match.telemetry.finishReason, "COMBAT_VICTORY");
  assert.deepEqual(match.events.slice(-6).map((event) => event.type), [
    "ATTACK_HIT", "ARMOR_DAMAGED", "STRUCTURE_DAMAGED", "MECH_DESTROYED", "MATCH_STATE_CHANGED", "MATCH_FINISHED",
  ]);
});

test("miss and hit against an already destroyed target apply no damage or duplicate KO", () => {
  const match = activeMatch();
  const target = match.combatants[1]!;
  setArmor(target, 0); target.structure = 1;
  const first = queuedHit(match, 0, 1, 2, "a");
  const late = queuedHit(match, 2, 1, 10, "b");
  stepMatch(match);
  assert.equal(target.lifecycle, "DESTROYED");
  assert.equal(match.combatants[0]!.kos, 1);
  assert.equal(match.combatants[2]!.kos, 0);
  assert.equal(match.events.filter((event) => event.type === "MECH_DESTROYED" && (event.payload as { combatantId: string }).combatantId === target.id).length, 1);
  assert.equal(match.events.filter((event) => event.type === "ATTACK_HIT" && (event.payload as { attackId: string }).attackId === first.id).length, 1);
  assert.equal(match.events.filter((event) => event.type === "ATTACK_HIT" && (event.payload as { attackId: string }).attackId === late.id).length, 1);
});

test("a stored miss removes no durability and consumes no damage RNG", () => {
  const match = activeMatch();
  const target = match.combatants[1]!;
  const before = { armor: structuredClone(target.armorSections), structure: target.structure };
  const draws = match.rngDrawCount;
  queuedHit(match, 0, 1, 1000, "miss", 1, "MISS");
  stepMatch(match);
  assert.deepEqual({ armor: target.armorSections, structure: target.structure }, before);
  assert.equal(match.damageContributions.length, 0);
  assert.equal(match.rngDrawCount, draws);
});

test("same-tick mutual destruction resolves every due attack and creates no winner", () => {
  const run = () => {
    const match = activeMatch();
    preEliminate(match, [2, 3, 4, 5, 6, 7]);
    const first = match.combatants[0]!; const second = match.combatants[1]!;
    setArmor(first, 0); first.structure = 1; setArmor(second, 0); second.structure = 1;
    queuedHit(match, 0, 1, 1, "a");
    queuedHit(match, 1, 0, 1, "b");
    const draws = match.rngDrawCount;
    stepMatch(match);
    return { match, draws, events: hashEventStream(match.events), state: hashFinalState(match) };
  };
  const firstRun = run(); const secondRun = run();
  assert.equal(firstRun.match.phase, MatchPhase.FINISHED);
  assert.equal(firstRun.match.telemetry.finishReason, "ZERO_SURVIVOR");
  assert.equal(firstRun.match.telemetry.winnerId, undefined);
  assert.equal(firstRun.match.rngDrawCount, firstRun.draws);
  const pair = firstRun.match.combatants.slice(0, 2);
  assert.ok(pair.every((combatant) => combatant.lifecycle === "DESTROYED"));
  assert.equal(pair[0]!.simultaneousEliminationGroupId, pair[1]!.simultaneousEliminationGroupId);
  assert.deepEqual(pair.map((combatant) => combatant.placement), [1, 2]);
  assert.equal(firstRun.events, secondRun.events);
  assert.equal(firstRun.state, secondRun.state);
});

test("three same-tick destructions share a group while placements follow attack order", () => {
  const match = activeMatch();
  preEliminate(match, [3, 4, 5, 6, 7]);
  for (const combatant of match.combatants.slice(0, 3)) { setArmor(combatant, 0); combatant.structure = 1; }
  queuedHit(match, 0, 1, 1, "a");
  queuedHit(match, 1, 2, 1, "b");
  queuedHit(match, 2, 0, 1, "c");
  stepMatch(match);
  const trio = match.combatants.slice(0, 3);
  assert.equal(new Set(trio.map((item) => item.simultaneousEliminationGroupId)).size, 1);
  assert.deepEqual(trio.map((item) => item.placement), [1, 3, 2]);
  assert.equal(match.telemetry.finishReason, "ZERO_SURVIVOR");
});

test("a projectile survives shooter destruction and can later destroy its target", () => {
  const match = activeMatch();
  const shooter = match.combatants[0]!; const target = match.combatants[1]!;
  setArmor(shooter, 0); shooter.structure = 1; setArmor(target, 0); target.structure = 1;
  const projectile = queuedHit(match, 0, 1, 1, "delayed", 2);
  queuedHit(match, 2, 0, 1, "shooter-kill");
  stepMatch(match);
  assert.equal(shooter.lifecycle, "DESTROYED");
  assert.equal(projectile.status, "IN_FLIGHT");
  const draws = match.rngDrawCount;
  stepMatch(match);
  assert.equal(projectile.status, "RESOLVED");
  assert.equal(target.lifecycle, "DESTROYED");
  assert.equal(match.rngDrawCount, draws);
});

test("destroyed combatants remain inert and cannot fire or move on later ticks", () => {
  const match = activeMatch();
  const destroyed = match.combatants[0]!;
  const target = match.combatants[1]!;
  setArmor(destroyed, 0); destroyed.structure = 1;
  queuedHit(match, 2, 0, 1, "destroy");
  stepMatch(match);
  const position = { ...destroyed.position! };
  const attacks = match.attacks.length;
  const draws = match.rngDrawCount;
  stepMatch(match, { firingRequests: [{ attackerId: destroyed.id, targetId: target.id, weaponGroupId: destroyed.weaponGroups[0]!.id }] });
  assert.deepEqual(destroyed.position, position);
  assert.deepEqual(destroyed.velocity, { x: 0, y: 0 });
  assert.equal(match.attacks.length, attacks);
  assert.equal(match.rngDrawCount, draws);
});

test("more than one survivor continues and combat victory beats same-tick hard timeout", () => {
  const continuing = activeMatch();
  setArmor(continuing.combatants[1]!, 0); continuing.combatants[1]!.structure = 1;
  queuedHit(continuing, 0, 1, 1, "one-of-eight");
  stepMatch(continuing);
  assert.notEqual(continuing.phase, MatchPhase.FINISHED);

  const decisive = activeMatch();
  preEliminate(decisive, [2, 3, 4, 5, 6, 7]);
  setArmor(decisive.combatants[1]!, 0); decisive.combatants[1]!.structure = 1;
  decisive.tick = decisive.activeStartTick! + decisive.configuration.rules.hardTimeoutAfterActiveTicks - 1;
  queuedHit(decisive, 0, 1, 1, "limit");
  stepMatch(decisive);
  assert.equal(decisive.telemetry.finishReason, "COMBAT_VICTORY");
  assert.equal(decisive.telemetry.hardTimeout, false);
  assert.equal(decisive.events.filter((event) => event.type === "MATCH_FINISHED").length, 1);
});

test("scripted eight-combatant production firing reaches deterministic combat victory", () => {
  const run = () => {
    const match = activeMatch("0000000000000008");
    suspendTargeting(match);
    const winner = match.combatants[7]!;
    let targetIndex = 0;
    let guard = 0;
    while (match.phase !== MatchPhase.FINISHED && guard < 20_000) {
      const target = match.combatants[targetIndex]!;
      if (target.lifecycle === "DESTROYED") { targetIndex += 1; continue; }
      setArmor(target, 0);
      target.structure = Math.min(target.structure, 1);
      placePair(winner, target, 18);
      stepMatch(match, { firingRequests: [{ attackerId: winner.id, targetId: target.id, weaponGroupId: groupId(winner, "autocannons") }] });
      guard += 1;
    }
    assert.ok(guard < 20_000);
    return { match, eventHash: hashEventStream(match.events), finalHash: hashFinalState(match) };
  };
  const first = run(); const second = run();
  assert.equal(first.match.phase, MatchPhase.FINISHED);
  assert.equal(first.match.telemetry.finishReason, "COMBAT_VICTORY");
  assert.equal(first.match.telemetry.winnerId, first.match.combatants[7]!.id);
  assert.equal(first.match.combatants[7]!.kos, 7);
  assert.deepEqual([...first.match.combatants.map((item) => item.placement)].sort((a, b) => a! - b!), [1,2,3,4,5,6,7,8]);
  assert.equal(first.eventHash, second.eventHash);
  assert.equal(first.finalHash, second.finalHash);
  assert.equal(first.match.tick, 1520);
  assert.equal(first.match.rngDrawCount, 21);
  assert.equal(first.eventHash, "29a54cd96e4a92ef896b804d51468bfe543c96726924d5c475c17b26facc2091");
  assert.equal(first.finalHash, "c7efd6e8267db95b9afe3e51dcc07a28fe4cb7166ac5a882a235f17e1c4af6f1");
});
