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
  assert.equal(hashEventStream(first.match.events), "098610a8f3991e4203b4dc02197bee3eaf5b3328b065a7a41911a88bdcbbad75");
  assert.equal(hashFinalState(first.match), "3fc9410efa97d978ce21287d01ce687626c85605f40280701d83bfd214d71736");
  assert.equal(first.match.rngDrawCount, first.draws);
  assert.equal(second.match.rngDrawCount, second.draws);
});
