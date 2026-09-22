import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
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
    "1694ffc2e0993d9caebe391c4bc6c19590d79828002375da4d89a9ae8a9d7e66",
  );
  assert.equal(
    hashFinalState(first),
    "a3ab3b9fe736e50a3ed566c4bb06cf15a58b54bfd7dea6d429d3f9b492f25e39",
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
});
