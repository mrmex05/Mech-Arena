import assert from "node:assert/strict";
import test from "node:test";
import { applyThermalTick, coolHeat, determineHeatState, environmentalHeatPerTick, evaluateThermalFire, projectedHeat } from "../../../src/combat/heat.js";
import { HEAT_RULES } from "../../../src/content/combat-rules.js";

const thresholds = HEAT_RULES.thresholds;

test("cooling uses fixed ticks and never becomes negative", () => {
  assert.equal(coolHeat(20, 10, 60), 20 - 10 / 60);
  assert.equal(coolHeat(20, 10, 60, 60), 10);
  assert.equal(coolHeat(1, 10, 60, 60), 0);
  assert.equal(coolHeat(20, 10, 60), coolHeat(20, 10, 60));
});

test("heat capacity changes thresholds, not configured cooling", () => {
  assert.equal(determineHeatState(42, 70, "NORMAL", thresholds), "HOT");
  assert.equal(determineHeatState(60, 100, "NORMAL", thresholds), "HOT");
  assert.equal(coolHeat(50, 10, 60), coolHeat(50, 10, 60));
});

test("heat states use exact thresholds and hysteresis", () => {
  assert.equal(determineHeatState(59.999, 100, "NORMAL", thresholds), "NORMAL");
  assert.equal(determineHeatState(60, 100, "NORMAL", thresholds), "HOT");
  assert.equal(determineHeatState(57, 100, "HOT", thresholds), "HOT");
  assert.equal(determineHeatState(55, 100, "HOT", thresholds), "HOT");
  assert.equal(determineHeatState(54.999, 100, "HOT", thresholds), "NORMAL");
  assert.equal(determineHeatState(85, 100, "HOT", thresholds), "CRITICAL");
  assert.equal(determineHeatState(80, 100, "CRITICAL", thresholds), "CRITICAL");
  assert.equal(determineHeatState(75, 100, "CRITICAL", thresholds), "CRITICAL");
  assert.equal(determineHeatState(74.999, 100, "CRITICAL", thresholds), "HOT");
});

test("projected heat and thermal legality remain pure", () => {
  const heat = [8, 8] as const;
  assert.equal(projectedHeat(40, heat), 56);
  assert.equal(evaluateThermalFire({ state: "NORMAL", currentHeat: 84, capacity: 100, generatedHeat: [16], thresholds }).reason, "THERMALLY_ALLOWED");
  assert.equal(evaluateThermalFire({ state: "NORMAL", currentHeat: 85, capacity: 100, generatedHeat: [16], thresholds }).reason, "WOULD_EXCEED_CAPACITY");
  assert.equal(evaluateThermalFire({ state: "HOT", currentHeat: 70, capacity: 100, generatedHeat: [15], thresholds }).reason, "WOULD_ENTER_CRITICAL");
  assert.equal(evaluateThermalFire({ state: "CRITICAL", currentHeat: 80, capacity: 100, generatedHeat: [1], thresholds }).reason, "CRITICAL_HEAT_GENERATION_WITHHELD");
  assert.equal(evaluateThermalFire({ state: "CRITICAL", currentHeat: 80, capacity: 100, generatedHeat: [0], thresholds }).allowed, true);
  assert.equal(evaluateThermalFire({ state: "CRITICAL", currentHeat: 105, capacity: 100, generatedHeat: [0], thresholds }).allowed, true);
  assert.deepEqual(heat, [8, 8]);
});

test("environmental heat hook supports zero baseline and deterministic linear ramp", () => {
  assert.equal(environmentalHeatPerTick(HEAT_RULES.environmental, 120, 60), 0);
  assert.equal(environmentalHeatPerTick({ baseHeatPerSecond: 3, linearRampHeatPerSecondPerSecond: 0.5 }, 120, 60), 4 / 60);
  const result = applyThermalTick({ heat: { current: 60, capacity: 100, coolingPerSecond: 10, state: "NORMAL" }, thresholds, environmentalHeat: 1, tickRate: 60 });
  assert.equal(result.environmentalHeatAdded, 1);
  assert.equal(result.nextHeat, 60 + 1 - 10 / 60);
  assert.equal(result.nextState, "HOT");
});

test("invalid heat values are rejected rather than clamped", () => {
  assert.throws(() => coolHeat(Number.NaN, 10, 60));
  assert.throws(() => determineHeatState(1, 0, "NORMAL", thresholds));
  assert.throws(() => projectedHeat(1, [-1]));
  assert.throws(() => environmentalHeatPerTick({ baseHeatPerSecond: -1, linearRampHeatPerSecondPerSecond: 0 }, 0, 60));
});
