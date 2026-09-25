import assert from "node:assert/strict";
import test from "node:test";
import { scoreKnownTarget, stepBalancedTargeting } from "../../src/ai/balanced-targeting.js";
import { emitEvent } from "../../src/events/event-emitter.js";
import type { WeaponGroupFiredPayload } from "../../src/domain/event.js";
import { activeMatch, setArmor } from "../helpers/combat.js";

function controlled(count: number) {
  const match = activeMatch("0123456789abcdef");
  match.combatants.forEach((combatant, index) => {
    combatant.lifecycle = index < count ? "ACTIVE" : "DESTROYED";
    combatant.ai.nextDecisionTick = index === 0 ? match.tick : Number.MAX_SAFE_INTEGER;
    combatant.ai.targetMemories = [];
    combatant.ai.incomingThreats = [];
  });
  return match;
}

test("LOS loss retains copied memory until the first invalid expiry tick", () => {
  const match = controlled(2); const observer = match.combatants[0]!; const enemy = match.combatants[1]!;
  observer.position = { x: -15, y: 8 }; enemy.position = { x: 15, y: 8 }; enemy.velocity = { x: 2, y: 0 };
  stepBalancedTargeting(match);
  const remembered = structuredClone(observer.ai.targetMemories[0]!);
  const rememberedScore = scoreKnownTarget(match, observer, remembered);
  assert.equal(remembered.expiresTick, match.tick + 120);

  observer.position = { x: -15, y: 0 };
  match.tick += 1;
  const beforeHiddenMutation = scoreKnownTarget(match, observer, observer.ai.targetMemories[0]!);
  enemy.position = { x: 25, y: 0 }; enemy.velocity = { x: 99, y: 99 };
  setArmor(enemy, 1); enemy.structure = 1; enemy.ai.currentTargetId = match.combatants[7]!.id;
  match.tick += 118; observer.ai.nextDecisionTick = match.tick;
  stepBalancedTargeting(match);
  const hiddenScore = scoreKnownTarget(match, observer, observer.ai.targetMemories[0]!);
  assert.equal(hiddenScore.score, beforeHiddenMutation.score);
  assert.deepEqual(hiddenScore.knownPosition, rememberedScore.knownPosition);
  assert.deepEqual(observer.ai.targetMemories[0]!.lastKnownPosition, remembered.lastKnownPosition);
  assert.deepEqual(observer.ai.targetMemories[0]!.lastKnownVelocity, remembered.lastKnownVelocity);
  assert.equal(observer.ai.currentTargetId, enemy.id);
  match.tick += 1; observer.ai.nextDecisionTick = match.tick;
  stepBalancedTargeting(match);
  assert.equal(observer.ai.targetMemories.length, 0);
  assert.equal(observer.ai.currentTargetId, undefined);
  assert.equal(match.events.at(-1)!.type, "TARGET_LOST");
});

test("no operational enemies produces no target, event, or RNG draw", () => {
  const match = controlled(1); const observer = match.combatants[0]!;
  const events = match.events.length; const draws = match.rngDrawCount;
  stepBalancedTargeting(match);
  assert.equal(observer.ai.currentTargetId, undefined);
  assert.equal(observer.ai.lastDecisionReason, "NO_VALID_TARGET");
  assert.equal(match.events.length, events);
  assert.equal(match.rngDrawCount, draws);
});

test("commitment holds a modest alternative, then a sufficiently better target switches after 120 ticks", () => {
  const match = controlled(3); const observer = match.combatants[0]!; const first = match.combatants[1]!; const better = match.combatants[2]!;
  observer.position = { x: 0, y: -35 }; first.position = { x: 12, y: -35 }; better.position = { x: 50, y: -35 };
  stepBalancedTargeting(match); assert.equal(observer.ai.currentTargetId, first.id);
  better.position = { x: 15, y: -35 }; match.tick += 15; observer.ai.nextDecisionTick = match.tick;
  stepBalancedTargeting(match); assert.equal(observer.ai.currentTargetId, first.id);
  match.tick = observer.ai.commitmentStartedTick! + 120; observer.ai.nextDecisionTick = match.tick;
  first.position = { x: 58, y: -35 };
  stepBalancedTargeting(match); assert.equal(observer.ai.currentTargetId, better.id);
  assert.equal(observer.ai.lastDecisionReason, "ORDINARY_REPLACEMENT");
});

test("destroyed committed target invalidates immediately without tie RNG", () => {
  const match = controlled(3); const observer = match.combatants[0]!;
  observer.position = { x: 0, y: -35 }; match.combatants[1]!.position = { x: 8, y: -35 }; match.combatants[2]!.position = { x: 20, y: -35 };
  stepBalancedTargeting(match); const old = observer.ai.currentTargetId!;
  match.combatants.find((item) => item.id === old)!.lifecycle = "DESTROYED";
  const draws = match.rngDrawCount; match.tick += 1;
  stepBalancedTargeting(match);
  assert.notEqual(observer.ai.currentTargetId, old);
  assert.equal(match.rngDrawCount, draws);
  assert.deepEqual(match.events.slice(-2).map((event) => event.type), ["TARGET_LOST", "TARGET_SELECTED"]);
});

test("near recent attacker overrides; distant or non-attacker does not; cooldown prevents flicker", () => {
  const match = controlled(4); const observer = match.combatants[0]!; const current = match.combatants[1]!; const threat = match.combatants[2]!; const bystander = match.combatants[3]!;
  observer.position = { x: 0, y: -35 }; current.position = { x: 35, y: -35 }; threat.position = { x: 10, y: -35 }; bystander.position = { x: -8, y: -35 };
  observer.ai.currentTargetId = current.id; observer.ai.commitmentStartedTick = match.tick; observer.ai.nextDecisionTick = match.tick;
  stepBalancedTargeting(match);
  assert.equal(observer.ai.currentTargetId, current.id);
  observer.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  emitEvent<WeaponGroupFiredPayload>(match, "WEAPON_GROUP_FIRED", { attackerId: threat.id, targetId: observer.id, weaponGroupId: threat.weaponGroups[0]!.id, weaponInstanceIds: [], heatGenerated: 0, attackCount: 0 });
  stepBalancedTargeting(match);
  assert.equal(observer.ai.currentTargetId, threat.id);
  assert.equal(observer.ai.lastDecisionReason, "IMMEDIATE_THREAT_OVERRIDE");
  const cooldown = observer.ai.threatOverrideCooldownUntilTick;
  emitEvent<WeaponGroupFiredPayload>(match, "WEAPON_GROUP_FIRED", { attackerId: bystander.id, targetId: observer.id, weaponGroupId: bystander.weaponGroups[0]!.id, weaponInstanceIds: [], heatGenerated: 0, attackCount: 0 });
  match.tick += 1; stepBalancedTargeting(match);
  assert.equal(observer.ai.currentTargetId, threat.id);
  assert.ok(match.tick < cooldown);

  const distant = controlled(3); const distantObserver = distant.combatants[0]!; const distantCurrent = distant.combatants[1]!; const distantAttacker = distant.combatants[2]!;
  distantObserver.position = { x: -50, y: -35 }; distantCurrent.position = { x: -40, y: -35 }; distantAttacker.position = { x: 40, y: -35 };
  distantObserver.ai.currentTargetId = distantCurrent.id; distantObserver.ai.commitmentStartedTick = distant.tick; distantObserver.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  emitEvent<WeaponGroupFiredPayload>(distant, "WEAPON_GROUP_FIRED", { attackerId: distantAttacker.id, targetId: distantObserver.id, weaponGroupId: distantAttacker.weaponGroups[0]!.id, weaponInstanceIds: [], heatGenerated: 0, attackCount: 0 });
  stepBalancedTargeting(distant);
  assert.equal(distantObserver.ai.currentTargetId, distantCurrent.id);

  const expired = controlled(3); const expiredObserver = expired.combatants[0]!; const expiredCurrent = expired.combatants[1]!; const oldAttacker = expired.combatants[2]!;
  expiredObserver.position = { x: 0, y: -35 }; expiredCurrent.position = { x: 30, y: -35 }; oldAttacker.position = { x: 8, y: -35 };
  expiredObserver.ai.currentTargetId = expiredCurrent.id; expiredObserver.ai.commitmentStartedTick = expired.tick; expiredObserver.ai.nextDecisionTick = expired.tick;
  stepBalancedTargeting(expired);
  emitEvent<WeaponGroupFiredPayload>(expired, "WEAPON_GROUP_FIRED", { attackerId: oldAttacker.id, targetId: expiredObserver.id, weaponGroupId: oldAttacker.weaponGroups[0]!.id, weaponInstanceIds: [], heatGenerated: 0, attackCount: 0 });
  expired.tick += 60; expiredObserver.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  stepBalancedTargeting(expired);
  assert.equal(expiredObserver.ai.currentTargetId, expiredCurrent.id);
});
