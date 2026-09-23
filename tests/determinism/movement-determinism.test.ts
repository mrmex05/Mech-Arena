import assert from "node:assert/strict";
import test from "node:test";
import { setMovementObjective } from "../../src/arena/movement.js";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { stepMatch } from "../../src/core/step-match.js";
import { MatchPhase } from "../../src/domain/match.js";
import { hashEventStream } from "../../src/events/event-serialization.js";

function runMovementScenario() {
  const match = initializeMatch(createStandardMatchConfiguration("0123456789abcdef"));
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match);
  const mover = match.combatants[0]!;
  for (const combatant of match.combatants.slice(1)) combatant.lifecycle = "DESTROYED";
  mover.position = { x: -15, y: 0 }; mover.facingRadians = 0;
  const draws = match.rngDrawCount;
  setMovementObjective(match, mover.id, { x: 15, y: 0 });
  for (let tick = 0; tick < 600; tick += 1) stepMatch(match);
  return { match, draws, path: mover.navigation!.path };
}

test("movement path, state, events, and RNG consumption repeat exactly", () => {
  const first = runMovementScenario(); const second = runMovementScenario();
  assert.deepEqual(first.path, second.path);
  assert.deepEqual(first.match.combatants[0]!.position, second.match.combatants[0]!.position);
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "757a6d6bcd7e9f501f734b0fb50e6ea2593652c5b01c2a6f0f10527513090710");
  assert.equal(hashFinalState(first.match), "b359c1129adec849213dc25163f6a8b734e5b45f4848c6db894e7db65659741e");
  assert.equal(first.match.rngDrawCount, first.draws);
  assert.equal(second.match.rngDrawCount, second.draws);
});
