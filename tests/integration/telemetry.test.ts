import test from "node:test";
import assert from "node:assert/strict";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { stepMatch } from "../../src/core/step-match.js";
import { MatchPhase } from "../../src/domain/match.js";
import { hashEventStream } from "../../src/events/event-serialization.js";
import { finalizeTelemetry, hashFinalTelemetry } from "../../src/telemetry/accumulator.js";

function run() {
  const match = initializeMatch(createStandardMatchConfiguration("0123456789abcdef"));
  while (match.phase !== MatchPhase.FINISHED) stepMatch(match, { fireControlMode: "BALANCED_AUTONOMOUS" });
  const telemetry = finalizeTelemetry(match);
  return { match, telemetry, telemetryHash: hashFinalTelemetry(telemetry), eventHash: hashEventStream(match.events), stateHash: hashFinalState(match) };
}

test("observational telemetry repeats without changing the Stage 6B gameplay identity", () => {
  const first = run(); const second = run();
  assert.equal(first.eventHash, "a38f4ea3affa6914a3dcffeba6499f26afa44e0f234322170eff0fb4a72c6f2c");
  assert.equal(first.stateHash, "d3fe150a871fded37188de28ccea7f0a40323567fe1165422d107b05c8e0fb7d");
  assert.equal(first.match.rngDrawCount, 314); assert.equal(first.match.tick, 10861);
  assert.equal(first.telemetryHash, "381bd3f36f0b820e9ca7b396aefcda0b2ff5fe37b491c71f262189d8d7eab6dc");
  assert.deepEqual(first.telemetry, second.telemetry); assert.equal(first.telemetryHash, second.telemetryHash);
  assert.ok(first.telemetry.outliers.some((item) => item.category === "HARD_TIMEOUT"));
  assert.ok(first.telemetry.outliers.some((item) => item.category === "OVER_120_SECOND_MATCH"));
});

test("telemetry completes combat, heat, movement, targeting, navigation, dogpile, and elimination metrics", () => {
  const { telemetry } = run();
  assert.equal(telemetry.combatants.length, 8); assert.equal(telemetry.hardTimeout, true); assert.equal(telemetry.durationSeconds, 180);
  assert.ok(telemetry.combatants.some((item) => item.missileLaunches > 0 && item.missileHits > 0 && item.missileMisses > 0));
  assert.ok(telemetry.combatants.some((item) => item.damageDealt > 0 && item.armorDamageDealt > 0 && item.structureDamageDealt > 0));
  assert.ok(telemetry.combatants.some((item) => item.kos > 0 && item.placement !== undefined));
  for (const item of telemetry.combatants) {
    assert.equal(item.hits + item.misses === 0 ? 0 : item.hits / (item.hits + item.misses), item.accuracy);
    assert.equal(item.heatStateTicks.NORMAL + item.heatStateTicks.HOT + item.heatStateTicks.CRITICAL, item.heatSamples);
    assert.ok(item.averageHeat >= 0 && item.maximumHeat >= item.averageHeat); assert.ok(item.distanceTraveled >= 0); assert.ok(item.pathRequests >= item.pathFailures);
    assert.equal(item.dogpileTicks.zero + item.dogpileTicks.one + item.dogpileTicks.two + item.dogpileTicks.threePlus, item.sampleTicks);
    assert.ok(item.stationaryPercent >= 0 && item.stationaryPercent <= 1); assert.ok(item.nearMaximumSpeedPercent >= 0 && item.nearMaximumSpeedPercent <= 1);
  }
  const assault = telemetry.combatants.find((item) => item.combatantId === "combatant-07")!;
  assert.equal(assault.heatWithheld, 21); assert.equal(assault.holdReasons.HOT_SELECTIVITY, 21);
  assert.ok(assault.targetAcquisitions > 0 && assault.targetLosses > 0); assert.ok(assault.averageCommitmentTicks !== undefined);
});

test("finalization reads immutable gameplay facts and consumes no RNG", () => {
  const { match } = run(); const beforeDraws = match.rngDrawCount; const beforeEvents = hashEventStream(match.events); const beforeState = hashFinalState(match);
  const eventPayload = match.events.find((item) => item.type === "ATTACK_HIT")!.payload;
  assert.equal(Object.isFrozen(eventPayload), true);
  finalizeTelemetry(match);
  assert.equal(match.rngDrawCount, beforeDraws); assert.equal(hashEventStream(match.events), beforeEvents); assert.equal(hashFinalState(match), beforeState);
});
