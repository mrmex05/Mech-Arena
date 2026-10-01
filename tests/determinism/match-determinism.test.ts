import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { deterministicMatchId, initializeMatch } from "../../src/core/initialize-match.js";
import { MOVEMENT_CONFIG } from "../../src/content/movement.js";
import { BASE_RULES_SECONDS } from "../../src/content/rules.js";
import { ACCURACY_RULES, HEAT_RULES } from "../../src/content/combat-rules.js";
import { BALANCED_AI_CONFIG } from "../../src/content/balanced-ai.js";
import { hashRulesConfiguration } from "../../src/core/rules-configuration-identity.js";
import {
  createReplayManifest,
  normalizeReplayManifest,
} from "../../src/core/replay-manifest.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { stepMatch } from "../../src/core/step-match.js";
import { MatchPhase } from "../../src/domain/match.js";
import {
  hashEventStream,
  serializeEventStream,
} from "../../src/events/event-serialization.js";

function runSynthetic(seed: string) {
  const match = initializeMatch(createStandardMatchConfiguration(seed));
  while (match.phase !== MatchPhase.FINISHED) {
    stepMatch(match);
  }
  return match;
}

function spawnPermutation(seed: string): string[] {
  return initializeMatch(createStandardMatchConfiguration(seed)).combatants.map(
    ({ spawnId }) => spawnId!,
  );
}

test("seeded spawn permutation repeats and differing seeds can differ", () => {
  const first = spawnPermutation("0123456789abcdef");
  assert.deepEqual(first, spawnPermutation("0123456789abcdef"));
  assert.notDeepEqual(first, spawnPermutation("0000000000000000"));
});

test("identical synthetic inputs produce identical canonical events and state", () => {
  const first = runSynthetic("0123456789abcdef");
  const second = runSynthetic("0123456789abcdef");
  assert.deepEqual(serializeEventStream(first.events), serializeEventStream(second.events));
  assert.equal(hashEventStream(first.events), hashEventStream(second.events));
  assert.equal(hashFinalState(first), hashFinalState(second));
  assert.equal(
    hashEventStream(first.events),
    "1378f4214a8628bd895883df2f80c3a6624bdac0eb8360df8c9c27fb768aa81b",
  );
  assert.equal(
    hashFinalState(first),
    "994223ae8b06c42ca8bb5b16064ef6e618d62f8778a6e81e136904aef6bc045a",
  );
  assert.equal(first.rngDrawCount, 7);
  assert.equal(second.rngDrawCount, 7);
});

test("replay manifests normalize deterministically", () => {
  const match = runSynthetic("ffffffffffffffff");
  const manifest = createReplayManifest(match);
  const first = normalizeReplayManifest(manifest);
  const second = normalizeReplayManifest(structuredClone(manifest));
  assert.equal(canonicalJson(first), canonicalJson(second));
  assert.equal(first.expectedVerification?.eventStreamSha256, hashEventStream(match.events));
  assert.equal(first.expectedVerification?.finalStateSha256, hashFinalState(match));
  assert.equal(
    first.deterministicInputs.rulesConfigurationHashSha256,
    match.configuration.rulesConfigurationHashSha256,
  );
});

test("authoritative movement configuration changes rules and match identity", () => {
  const configuration = createStandardMatchConfiguration("0123456789abcdef");
  const changedRulesHash = hashRulesConfiguration(
    BASE_RULES_SECONDS,
    configuration.rules,
    { ...MOVEMENT_CONFIG, waypointTolerance: MOVEMENT_CONFIG.waypointTolerance + 0.01 },
    ACCURACY_RULES,
    HEAT_RULES,
    BALANCED_AI_CONFIG,
  );
  assert.notEqual(changedRulesHash, configuration.rulesConfigurationHashSha256);
  assert.notEqual(
    deterministicMatchId({ ...configuration, rulesConfigurationHashSha256: changedRulesHash }),
    deterministicMatchId(configuration),
  );
});

test("authoritative Stage 5A rules change rules and match identity", () => {
  const configuration = createStandardMatchConfiguration("0123456789abcdef");
  const changedRulesHash = hashRulesConfiguration(
    BASE_RULES_SECONDS,
    configuration.rules,
    MOVEMENT_CONFIG,
    { ...ACCURACY_RULES, maximumAccuracy: 0.94 },
    HEAT_RULES,
    BALANCED_AI_CONFIG,
  );
  assert.notEqual(changedRulesHash, configuration.rulesConfigurationHashSha256);
  assert.notEqual(
    deterministicMatchId({ ...configuration, rulesConfigurationHashSha256: changedRulesHash }),
    deterministicMatchId(configuration),
  );
});
