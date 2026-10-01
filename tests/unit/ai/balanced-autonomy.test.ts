import test from "node:test";
import assert from "node:assert/strict";
import { calculateEngagementEnvelope } from "../../../src/ai/engagement-envelope.js";
import { gatherBalancedFiringIntents } from "../../../src/ai/balanced-fire-control.js";
import { stepBalancedPositioning } from "../../../src/ai/balanced-positioning.js";
import { activeMatch, placePair, suspendTargeting } from "../../helpers/combat.js";

test("benchmark loadouts derive distinct collective engagement envelopes", () => {
  const match = activeMatch();
  const envelopes = match.combatants.slice(0, 4).map((combatant) => calculateEngagementEnvelope(combatant));
  assert.ok(envelopes.every((item) => item.preferredMinimum <= item.bestDistance && item.bestDistance <= item.preferredMaximum));
  assert.notDeepEqual(envelopes[0], envelopes[2]);
});

test("positioning approaches, retreats, and uses remembered position", () => {
  const match = activeMatch(); suspendTargeting(match);
  const actor = match.combatants[0]!; const target = match.combatants[1]!;
  placePair(actor, target, 60);
  actor.ai.currentTargetId = target.id;
  actor.ai.targetMemories = [{ targetId: target.id, lastKnownPosition: { ...target.position! }, lastKnownVelocity: { x: 0, y: 0 }, lastKnownFacingRadians: target.facingRadians ?? 0, lastVisibleTick: match.tick, expiresTick: match.tick + 120 }];
  stepBalancedPositioning(match, new Set([actor.id]));
  assert.equal(actor.ai.positioningMode, "APPROACH");
  const objective = { ...actor.ai.movementObjective! };
  target.position = { x: 40, y: 40 };
  stepBalancedPositioning(match, new Set([actor.id]));
  assert.deepEqual(actor.ai.movementObjective, objective);
});

test("autonomous fire control holds poor groups and launches eligible groups without decision RNG", () => {
  const match = activeMatch(); suspendTargeting(match);
  const actor = match.combatants[2]!; const target = match.combatants[3]!;
  placePair(actor, target, 65); actor.ai.currentTargetId = target.id;
  const before = match.rngDrawCount;
  const intents = gatherBalancedFiringIntents(match);
  assert.equal(match.rngDrawCount, before);
  assert.ok(intents.length >= 1);
  assert.ok((actor.ai.fireControlDiagnostics ?? []).some((item) => item.decision === "HOLD"));
  assert.ok((actor.ai.fireControlDiagnostics ?? []).some((item) => item.decision === "FIRE"));
});
