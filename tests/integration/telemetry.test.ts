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

test("Stage 8D search gameplay and observational telemetry repeat", () => {
  const first = run(); const second = run();
  assert.equal(first.eventHash, "5879d19434f6268be7dead0ed9abe93670b8faae24da56ef08d85e877a61f912");
  assert.equal(first.stateHash, "659fbbcc040d8f564b2956fc9cb9671661953f0fa164926a2550731a48f8655e");
  assert.equal(first.match.rngDrawCount, 340); assert.equal(first.match.tick, 2396);
  assert.equal(first.telemetryHash, "3cb6c206bcd9202070d2a343ece03dcf10e8254db0fee1514a905370b0ac83a5");
  assert.deepEqual(first.telemetry, second.telemetry); assert.equal(first.telemetryHash, second.telemetryHash);
  assert.equal(first.telemetry.finishReason, "COMBAT_VICTORY");
  assert.ok(first.telemetry.combatants.some((item) => item.searchReacquisitions > 0));
});

test("telemetry completes combat, heat, movement, targeting, navigation, dogpile, and elimination metrics", () => {
  const { telemetry } = run();
  assert.equal(telemetry.combatants.length, 8); assert.equal(telemetry.hardTimeout, false); assert.equal(telemetry.durationTicks, 2335);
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
