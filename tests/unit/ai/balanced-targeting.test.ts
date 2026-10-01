import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { calculateLoadoutUtility, scoreKnownTarget, stepBalancedTargeting } from "../../../src/ai/balanced-targeting.js";
import { BALANCED_AI_CONFIG } from "../../../src/content/balanced-ai.js";
import type { CombatantState } from "../../../src/domain/combatant.js";
import type { TargetMemory } from "../../../src/domain/ai-state.js";
import { activeMatch } from "../../helpers/combat.js";

function controlled(count: number) {
  const match = activeMatch();
  match.combatants.forEach((combatant, index) => {
    combatant.lifecycle = index < count ? "ACTIVE" : "DESTROYED";
    combatant.ai.nextDecisionTick = index === 0 ? match.tick : Number.MAX_SAFE_INTEGER;
    combatant.ai.targetMemories = [];
    combatant.ai.incomingThreats = [];
  });
  return match;
}

test("one visible enemy is acquired with no tie draw", () => {
  const match = controlled(2); const observer = match.combatants[0]!; const enemy = match.combatants[1]!;
  observer.position = { x: -10, y: -35 }; enemy.position = { x: 10, y: -35 };
  const draws = match.rngDrawCount;
  stepBalancedTargeting(match);
  assert.equal(observer.ai.currentTargetId, enemy.id);
  assert.equal(observer.ai.commitmentStartedTick, match.tick);
  assert.equal(match.rngDrawCount, draws);
  assert.equal(match.events.at(-1)!.type, "TARGET_SELECTED");
});

test("unique best uses no RNG while an exact tied best uses exactly one draw", () => {
  const unique = controlled(3); const observer = unique.combatants[0]!;
  observer.position = { x: 0, y: -35 }; unique.combatants[1]!.position = { x: 8, y: -35 }; unique.combatants[2]!.position = { x: 35, y: -35 };
  const beforeUnique = unique.rngDrawCount; stepBalancedTargeting(unique);
  assert.equal(observer.ai.currentTargetId, unique.combatants[1]!.id);
  assert.equal(unique.rngDrawCount, beforeUnique);

  const tied = controlled(3); const tiedObserver = tied.combatants[0]!;
  tiedObserver.position = { x: 0, y: -35 }; tied.combatants[1]!.position = { x: -10, y: -35 }; tied.combatants[2]!.position = { x: 10, y: -35 };
  const beforeTie = tied.rngDrawCount; stepBalancedTargeting(tied);
  assert.equal(tied.rngDrawCount, beforeTie + 1);
  assert.ok([tied.combatants[1]!.id, tied.combatants[2]!.id].includes(tiedObserver.ai.currentTargetId!));
});

test("loadout utility is mathematical expectation and independent of chassis labels", () => {
  const match = controlled(3); const light = match.combatants[0]!; const heavy = match.combatants[2]!;
  const lightAt8 = calculateLoadoutUtility(light, 8);
  const heavyAt8 = calculateLoadoutUtility(heavy, 8);
  const heavyAt70 = calculateLoadoutUtility(heavy, 70);
  assert.notEqual(lightAt8, heavyAt8);
  assert.notEqual(heavyAt8, heavyAt70);
  const sameChassisDifferentLoadout = {
    ...light,
    configuration: { ...light.configuration, equipment: heavy.configuration.equipment },
  } as CombatantState;
  assert.equal(calculateLoadoutUtility(sameChassisDifferentLoadout, 70), heavyAt70);
  const differentChassisSameLoadout = {
    ...heavy,
    configuration: { ...heavy.configuration, equipment: light.configuration.equipment },
  } as CombatantState;
  assert.equal(calculateLoadoutUtility(differentChassisSameLoadout, 8), lightAt8);
});

test("unreachable remembered position has zero accessibility without mutating navigation", () => {
  const match = controlled(2); const observer = match.combatants[0]!;
  observer.position = { x: -15, y: 0 };
  const memory: TargetMemory = { targetId: match.combatants[1]!.id, lastKnownPosition: { x: 0, y: 0 }, lastKnownVelocity: { x: 0, y: 0 }, lastKnownFacingRadians: 0, lastVisibleTick: match.tick - 1, expiresTick: match.tick + 10 };
  const score = scoreKnownTarget(match, observer, memory);
  assert.equal(score.accessibility, 0);
  assert.equal(observer.navigation, undefined);
});

test("Balanced targeting source contains no chassis or benchmark policy branches", () => {
  const source = readFileSync("src/ai/balanced-targeting.ts", "utf8");
  for (const forbidden of ["Light", "Medium", "Heavy", "Assault", "Skirmisher", "Brawler", "Fire Support"]) {
    assert.equal(source.includes(forbidden), false, forbidden);
  }
  assert.deepEqual(Object.keys(BALANCED_AI_CONFIG).sort(), [
    "accessibilityWeight", "angularAdvantageWeight", "angularCandidateOffsetsRadians", "angularLosWeight",
    "angularPathEfficiencyWeight", "commitmentSeconds", "decisionIntervalSeconds", "envelopeSampleStepWorldUnits",
    "facingPreservationArmorDeficitFraction", "hotMaximumFiringChance", "hotMinimumFiringChance", "incomingThreatBonus", "loadoutUtilityWeight",
    "objectiveChangeToleranceWorldUnits", "positioningAngularOffsetsRadians", "preferredEnvelopeUtilityFraction",
    "recentAttackEvidenceSeconds", "scoreTieEpsilon", "searchPointPolicyVersion",
    "tacticalCommitmentSeconds", "tacticalNoProgressTicks", "tacticalStaleSeconds",
    "tacticalTargetDisplacementWorldUnits", "tacticalTargetFacingChangeRadians", "targetMemorySeconds",
    "targetSwitchMargin", "threatCooldownSeconds", "threatDistance", "threatUrgencyMargin", "travelEfficiencyWeight",
  ]);
});
