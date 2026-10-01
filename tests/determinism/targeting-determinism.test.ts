import assert from "node:assert/strict";
import test from "node:test";
import { stepBalancedTargeting } from "../../src/ai/balanced-targeting.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { hashEventStream } from "../../src/events/event-serialization.js";
import { activeMatch } from "../helpers/combat.js";

function tiedFixture() {
  const match = activeMatch("0123456789abcdef");
  match.combatants.forEach((combatant, index) => {
    combatant.lifecycle = index < 3 ? "ACTIVE" : "DESTROYED";
    combatant.ai.nextDecisionTick = index === 0 ? match.tick : Number.MAX_SAFE_INTEGER;
  });
  match.combatants[0]!.position = { x: 0, y: -35 };
  match.combatants[1]!.position = { x: -10, y: -35 };
  match.combatants[2]!.position = { x: 10, y: -35 };
  const initialDraws = match.rngDrawCount;
  stepBalancedTargeting(match);
  return { match, initialDraws };
}

test("tied Balanced target selection reproduces memory, target, event, state, and one draw", () => {
  const first = tiedFixture(); const second = tiedFixture();
  assert.equal(first.initialDraws, 7);
  assert.equal(first.match.rngDrawCount, 8);
  assert.equal(first.match.combatants[0]!.ai.currentTargetId, second.match.combatants[0]!.ai.currentTargetId);
  assert.deepEqual(first.match.combatants[0]!.ai.targetMemories, second.match.combatants[0]!.ai.targetMemories);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(first.match.combatants[0]!.ai.currentTargetId, "combatant-02");
  assert.equal(hashEventStream(first.match.events), "8814f868a5e04f238ee5e04fb8c7507b457168dd2475761826d4af23cbb0b436");
  assert.equal(hashFinalState(first.match), "6fb213e0a91ae8a619a904ae4f1ae3d793b2f14e53cd708d1c1a558ac13fed65");
});
