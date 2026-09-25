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
  assert.equal(hashEventStream(first.match.events), "484de14614b9e3ae5a9f878466bc9f62188b80c62a85dfbbd9f37de6f4e257d1");
  assert.equal(hashFinalState(first.match), "07bb8f186eaaff42253b0a1d12dc84bed6ff3fb014a136137c2bc0a5fc6f552f");
});
