import assert from "node:assert/strict";
import test from "node:test";
import { MOVEMENT_CONFIG } from "../../../src/content/movement.js";
import { BASE_RULES_SECONDS, createTickRules } from "../../../src/content/rules.js";
import {
  hashRulesConfiguration,
  normalizeAuthoritativeMovementConfiguration,
} from "../../../src/core/rules-configuration-identity.js";
import { secondsToTicks } from "../../../src/core/time.js";

const ticks = createTickRules(secondsToTicks);

test("identical authoritative movement configuration has identical rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG);
  assert.equal(baseline, "96f509dabb27dd4868defb2468bafb169efd96c24f93290e5e034ee65a6d1fc9");
  assert.equal(
    baseline,
    hashRulesConfiguration(
      structuredClone(BASE_RULES_SECONDS),
      structuredClone(ticks),
      structuredClone(MOVEMENT_CONFIG),
    ),
  );
});

test("every authoritative movement field changes deterministic rules identity", () => {
  const baseline = hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG);
  for (const key of Object.keys(MOVEMENT_CONFIG) as (keyof typeof MOVEMENT_CONFIG)[]) {
    const changed = { ...MOVEMENT_CONFIG, [key]: MOVEMENT_CONFIG[key] + 1 };
    assert.notEqual(hashRulesConfiguration(BASE_RULES_SECONDS, ticks, changed), baseline, key);
  }
});

test("object key insertion order does not change deterministic rules identity", () => {
  const reordered = Object.fromEntries(Object.entries(MOVEMENT_CONFIG).reverse()) as unknown as typeof MOVEMENT_CONFIG;
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, reordered),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG),
  );
});

test("non-authoritative diagnostic properties are excluded by explicit normalization", () => {
  const withDiagnostic = { ...MOVEMENT_CONFIG, debugLabel: "ignored" };
  assert.deepEqual(
    normalizeAuthoritativeMovementConfiguration(withDiagnostic),
    MOVEMENT_CONFIG,
  );
  assert.equal(
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, withDiagnostic),
    hashRulesConfiguration(BASE_RULES_SECONDS, ticks, MOVEMENT_CONFIG),
  );
});
