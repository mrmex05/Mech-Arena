import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { MatchPhase } from "../../src/domain/match.js";
import { stepMatch } from "../../src/core/step-match.js";
import { transitionMatch } from "../../src/core/state-machine.js";

test("initialization and deployment follow valid state transitions", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  assert.equal(match.phase, MatchPhase.INITIALIZING);
  assert.equal(match.combatants.length, 8);
  assert.equal(match.events[0]?.type, "MATCH_STARTED");
  assert.equal(match.events.filter(({ type }) => type === "SPAWN_ASSIGNED").length, 8);

  stepMatch(match);
  assert.equal(match.phase, MatchPhase.DEPLOYMENT);
  assert.throws(() => transitionMatch(match, MatchPhase.ESCALATION));
});

test("all eight combatants activate on the same simulation tick", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  while (match.phase !== MatchPhase.ACTIVE) {
    stepMatch(match);
  }
  const ticks = new Set(match.combatants.map(({ activationTick }) => activationTick));
  assert.equal(ticks.size, 1);
  assert.equal([...ticks][0], match.activeStartTick);
  assert.ok(match.combatants.every(({ lifecycle }) => lifecycle === "ACTIVE"));
  assert.equal(
    match.events.filter(({ type }) => type === "COMBATANT_ACTIVATED").length,
    8,
  );
});

test("synthetic match escalates and finalizes at the hard timeout", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  while (match.phase !== MatchPhase.FINISHED) {
    stepMatch(match);
  }
  assert.equal(
    match.escalationStartTick,
    match.activeStartTick! + match.configuration.rules.escalationAfterActiveTicks,
  );
  assert.equal(
    match.finishedTick,
    match.activeStartTick! + match.configuration.rules.hardTimeoutAfterActiveTicks,
  );
  assert.equal(match.telemetry.escalationTriggered, true);
  assert.equal(match.telemetry.hardTimeout, true);
  assert.equal(match.events.at(-1)?.type, "MATCH_FINISHED");
  assert.throws(() => stepMatch(match));
});

test("event sequence numbers are contiguous and deterministic", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0000000000000000"),
  );
  while (match.phase !== MatchPhase.ACTIVE) {
    stepMatch(match);
  }
  assert.deepEqual(
    match.events.map(({ sequence }) => sequence),
    Array.from({ length: match.events.length }, (_, index) => index),
  );
});
