import test from "node:test";
import assert from "node:assert/strict";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { stepMatch } from "../../src/core/step-match.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { hashEventStream } from "../../src/events/event-serialization.js";
import { MatchPhase } from "../../src/domain/match.js";

function run(seed: string) {
  const match = initializeMatch(createStandardMatchConfiguration(seed));
  while (match.phase !== MatchPhase.FINISHED) stepMatch(match, { fireControlMode: "BALANCED_AUTONOMOUS" });
  return { match, eventHash: hashEventStream(match.events), stateHash: hashFinalState(match) };
}

test("standard eight-mech Balanced FFA runs autonomously and repeats exactly", () => {
  const first = run("0123456789abcdef"); const second = run("0123456789abcdef");
  assert.equal(first.eventHash, second.eventHash);
  assert.equal(first.stateHash, second.stateHash);
  assert.equal(first.match.rngDrawCount, second.match.rngDrawCount);
  assert.ok(first.match.events.some((event) => event.type === "TARGET_SELECTED"));
  assert.ok(first.match.events.some((event) => event.type === "MOVEMENT_INTENT_CHANGED"));
  assert.ok(first.match.events.some((event) => event.type === "WEAPON_GROUP_FIRED"));
  assert.ok(first.match.events.some((event) => event.type === "ARMOR_DAMAGED"));
});
