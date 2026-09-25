import assert from "node:assert/strict";
import test from "node:test";
import { MOVEMENT_CONFIG } from "../../../src/content/movement.js";
import { ACCURACY_RULES, DIRECTIONAL_ARMOR_RULES, HEAT_RULES } from "../../../src/content/combat-rules.js";
import { BASE_RULES_SECONDS, createTickRules } from "../../../src/content/rules.js";
import { BALANCED_AI_CONFIG } from "../../../src/content/balanced-ai.js";
import {
  hashRulesConfiguration,
  normalizeBalancedAiConfiguration,
  normalizeAuthoritativeMovementConfiguration,
} from "../../../src/core/rules-configuration-identity.js";
import { secondsToTicks } from "../../../src/core/time.js";

const ticks = createTickRules(secondsToTicks);

test("directional armor distribution participates in rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG);
  const changed = { distribution: { ...DIRECTIONAL_ARMOR_RULES.distribution, FRONT: 0.39, REAR: 0.21 } };
  assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG, changed), baseline);
});

test("identical authoritative movement configuration has identical rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG);
  assert.equal(
    baseline,
    hashRulesConfiguration(
      structuredClone(BASE_RULES_SECONDS),
      structuredClone(ticks),
      structuredClone(MOVEMENT_CONFIG),
      structuredClone(ACCURACY_RULES),
      structuredClone(HEAT_RULES),
      structuredClone(BALANCED_AI_CONFIG),
    ),
  );
  const aiWithDiagnostic = { ...BALANCED_AI_CONFIG, debugLabel: "ignored" };
  assert.deepEqual(normalizeBalancedAiConfiguration(aiWithDiagnostic), BALANCED_AI_CONFIG);
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, aiWithDiagnostic),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
  );
});

test("every authoritative movement field changes deterministic rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG);
  for (const key of Object.keys(MOVEMENT_CONFIG) as (keyof typeof MOVEMENT_CONFIG)[]) {
    const changed = { ...MOVEMENT_CONFIG, [key]: MOVEMENT_CONFIG[key] + 1 };
    assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, changed, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG), baseline, key);
  }
});

test("object key insertion order does not change deterministic rules identity", () => {
  const reordered = Object.fromEntries(Object.entries(MOVEMENT_CONFIG).reverse()) as unknown as typeof MOVEMENT_CONFIG;
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, reordered, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
  );
});

test("non-authoritative diagnostic properties are excluded by explicit normalization", () => {
  const withDiagnostic = { ...MOVEMENT_CONFIG, debugLabel: "ignored" };
  assert.deepEqual(
    normalizeAuthoritativeMovementConfiguration(withDiagnostic),
    MOVEMENT_CONFIG,
  );
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, withDiagnostic, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
  );
  const accuracyWithDiagnostic = { ...ACCURACY_RULES, debugLabel: "ignored" };
  const heatWithDiagnostic = { ...HEAT_RULES, debugLabel: "ignored" };
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, accuracyWithDiagnostic, heatWithDiagnostic, BALANCED_AI_CONFIG),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG),
  );
});

test("Stage 5A accuracy and heat families affect rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG);
  const accuracyVariants = [
    { ...ACCURACY_RULES, targetMovementPenalty: ACCURACY_RULES.targetMovementPenalty.map((point, index) => index === 1 ? { ...point, output: 0.031 } : point) },
    { ...ACCURACY_RULES, shooterMovementPenalty: ACCURACY_RULES.shooterMovementPenalty.map((point, index) => index === 1 ? { ...point, output: 0.011 } : point) },
    { ...ACCURACY_RULES, pilotModifier: 0.01 },
    { ...ACCURACY_RULES, maximumAccuracy: 0.94 },
    { ...ACCURACY_RULES, minimumFiringChance: 0.31 },
  ];
  for (const changed of accuracyVariants) {
    assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, changed, HEAT_RULES, BALANCED_AI_CONFIG), baseline);
  }
  const heatVariants = [
    { ...HEAT_RULES, thresholds: { ...HEAT_RULES.thresholds, hotEnterFraction: 0.61 } },
    { ...HEAT_RULES, environmental: { ...HEAT_RULES.environmental, baseHeatPerSecond: 1 } },
    { ...HEAT_RULES, environmental: { ...HEAT_RULES.environmental, linearRampHeatPerSecondPerSecond: 0.01 } },
  ];
  for (const changed of heatVariants) {
    assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, changed, BALANCED_AI_CONFIG), baseline);
  }
});

test("every authoritative Balanced AI field changes rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, BALANCED_AI_CONFIG);
  for (const key of Object.keys(BALANCED_AI_CONFIG) as (keyof typeof BALANCED_AI_CONFIG)[]) {
    const value = BALANCED_AI_CONFIG[key];
    const changed = { ...BALANCED_AI_CONFIG, [key]: typeof value === "number" ? value + 0.01 : [...value, 0.123] };
    assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG, ACCURACY_RULES, HEAT_RULES, changed), baseline, key);
  }
});
