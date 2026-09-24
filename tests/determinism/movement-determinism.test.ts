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
  assert.deepEqual(first.path, [
    { x: -9.51, y: 7.51 },
    { x: 9.51, y: 7.51 },
    { x: 15, y: 0 },
  ]);
  assert.deepEqual(first.match.combatants[0]!.position, second.match.combatants[0]!.position);
  assert.deepEqual(first.match.combatants[0]!.position, {
    x: 14.999999999999988,
    y: -7.521760991835436e-15,
  });
  assert.equal(first.match.combatants[0]!.navigation?.status, "ARRIVED");
  assert.equal(hashEventStream(first.match.events), hashEventStream(second.match.events));
  assert.equal(hashFinalState(first.match), hashFinalState(second.match));
  assert.equal(hashEventStream(first.match.events), "ad42b4000e57de4ce78d5da10dc629cb09f293385fffcbfbe4865900503eb6fd");
  assert.equal(hashFinalState(first.match), "5e60340098e6c5e5678c2d75e24e3285ddaeaec4328023e3d2af2d45ad16e96a");
  assert.equal(first.match.rngDrawCount, first.draws);
  assert.equal(second.match.rngDrawCount, second.draws);
});
