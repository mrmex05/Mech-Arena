import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { angularCandidates, evaluateBalancedTacticalMode, stepBalancedTactics } from "../../../src/ai/balanced-tactics.js";
import { resolveSharedAuthority, setMovementObjective, stepMovement, turnRate, maximumSpeed } from "../../../src/arena/movement.js";
import { BALANCED_AI_CONFIG } from "../../../src/content/balanced-ai.js";
import type { TargetMemory } from "../../../src/domain/ai-state.js";
import { activeMatch, placePair, suspendTargeting } from "../../helpers/combat.js";

function memoryFor(actor: ReturnType<typeof activeMatch>["combatants"][number], target: ReturnType<typeof activeMatch>["combatants"][number]): TargetMemory {
  return { targetId: target.id, lastKnownPosition: { ...target.position! }, lastKnownVelocity: { ...(target.velocity ?? { x: 0, y: 0 }) }, lastKnownFacingRadians: target.facingRadians ?? 0, lastVisibleTick: 1, expiresTick: 10_000 };
}

test("one generic tactical policy selects capability-driven modes", () => {
  assert.equal(evaluateBalancedTacticalMode({ hasTarget: false, angularCandidateAvailable: false, withinEnvelope: false, angularMobilityRatio: 0, nonFrontArmorDeficitFraction: 0, heatCritical: false }), "RECOVER_REASSESS");
  assert.equal(evaluateBalancedTacticalMode({ hasTarget: true, angularCandidateAvailable: true, withinEnvelope: true, angularMobilityRatio: .2, nonFrontArmorDeficitFraction: 0, heatCritical: false }), "ANGULAR_POSITIONING");
  assert.equal(evaluateBalancedTacticalMode({ hasTarget: true, angularCandidateAvailable: true, withinEnvelope: true, angularMobilityRatio: .2, nonFrontArmorDeficitFraction: .5, heatCritical: false }), "FACING_PRESERVATION");
  assert.equal(evaluateBalancedTacticalMode({ hasTarget: true, angularCandidateAvailable: false, withinEnvelope: true, angularMobilityRatio: .2, nonFrontArmorDeficitFraction: 0, heatCritical: false }), "FRONTAL_ENGAGEMENT");
});

test("angular candidates use copied perception and not hidden live target state", () => {
  const match = activeMatch(); suspendTargeting(match); const actor = match.combatants[0]!, target = match.combatants[1]!;
  placePair(actor, target, 20); target.facingRadians = .5; const memory = memoryFor(actor, target);
  const before = angularCandidates(match, actor, memory);
  target.position = { x: 35, y: 30 }; target.facingRadians = -2; target.armorSections.FRONT = 0; target.structure = 1; target.heat.current = target.heat.capacity; target.ai.currentTargetId = actor.id; target.ai.movementObjective = {x:1,y:2}; target.ai.fireControlDiagnostics = [{tick:1,weaponGroupId:"hidden",decision:"HOLD",reason:"hidden",withheldDueToHeat:false}];
  assert.deepEqual(angularCandidates(match, actor, memory), before);
});

test("scheduled tactics request one committed reachable angle and failed progress reassesses", () => {
  const match = activeMatch(); suspendTargeting(match); const actor = match.combatants[0]!, target = match.combatants[1]!;
  placePair(actor, target, 20); actor.ai.currentTargetId = target.id; actor.ai.targetMemories = [memoryFor(actor, target)];
  stepBalancedTactics(match, new Set([actor.id]));
  assert.equal(actor.ai.tactical.mode, "ANGULAR_POSITIONING"); assert.ok(actor.ai.tactical.angularObjective); assert.ok(actor.ai.facingIntentRadians !== undefined);
  const objective = structuredClone(actor.ai.tactical.angularObjective); match.tick += 15; actor.ai.targetMemories[0]!.lastKnownFacingRadians += .01;
  stepBalancedTactics(match, new Set([actor.id])); assert.deepEqual(actor.ai.tactical.angularObjective, objective);
  actor.ai.tactical.noProgressTicks = BALANCED_AI_CONFIG.tacticalNoProgressTicks; actor.ai.tactical.lastProgressPosition = { ...actor.position! }; match.tick = actor.ai.tactical.commitmentUntilTick;
  stepBalancedTactics(match, new Set([actor.id])); assert.equal(actor.ai.tactical.mode, "RECOVER_REASSESS"); assert.equal(actor.ai.tactical.angularObjective, undefined);
});

test("shared authority is finite and preserves physical caps", () => {
  const fullTurn = resolveSharedAuthority(0, Math.PI, .1, .2); assert.ok(fullTurn.rotationFraction + fullTurn.translationFraction <= 1 + 1e-12); assert.equal(fullTurn.translationBudget, 0); assert.ok(fullTurn.rotationUsed <= .1 + 1e-12);
  const aligned = resolveSharedAuthority(0, 0, .1, .2); assert.equal(aligned.translationBudget, .2); assert.equal(aligned.rotationUsed, 0);
});

test("production movement charges facing correction without snap strafe reverse or speed gain", () => {
  const run = (intent: number) => { const match = activeMatch(); suspendTargeting(match); const actor = match.combatants[0]!; actor.position = { x: -40, y: -40 }; actor.facingRadians = 0; actor.ai.facingIntentRadians = intent; assert.equal(setMovementObjective(match, actor.id, { x: -30, y: -40 }), true); const start = { ...actor.position }; stepMovement(match); return { actor, moved: Math.hypot(actor.position!.x - start.x, actor.position!.y - start.y), tickRate: match.configuration.rules.tickRate }; };
  const aligned = run(0), correcting = run(Math.PI / 2);
  assert.ok(aligned.moved <= maximumSpeed(aligned.actor) / aligned.tickRate + 1e-12); assert.ok(correcting.moved < aligned.moved);
  assert.ok(Math.abs(correcting.actor.facingRadians!) <= turnRate(correcting.actor) / correcting.tickRate + 1e-12); assert.equal(correcting.actor.position!.y, -40);
});

test("facing-authority sacrifice is not misreported as physical blockage or replanned", () => {
  const match = activeMatch(); suspendTargeting(match); const actor = match.combatants[0]!;
  actor.position = { x: -40, y: -40 }; actor.facingRadians = 0; actor.ai.facingIntentRadians = Math.PI / 2;
  assert.equal(setMovementObjective(match, actor.id, { x: -30, y: -40 }), true);
  for (let tick = 0; tick < 90; tick += 1) stepMovement(match);
  assert.equal(actor.navigation?.diagnostics.blockedTicks, 0);
  assert.equal(actor.navigation?.diagnostics.replans, 0);
  assert.ok(actor.ai.movementAuthority.translationForfeitedByFacing > 0);
});

test("production tactical source has no chassis build id or experimental imports", () => {
  const source = readFileSync("src/ai/balanced-tactics.ts", "utf8");
  for (const forbidden of ["Light", "Medium", "Heavy", "Assault", "Skirmisher", "Brawler", "spawnId", "buildDefinitionId", "experiments/"]) assert.equal(source.includes(forbidden), false, forbidden);
});
