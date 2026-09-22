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
    "5409cd7a0c63ef28355c7b2b204e92bc2aa7e58d0bdf9a88592205ba6fa2f682",
  );
  assert.equal(
    hashFinalState(first),
    "1e7b387a7a0e53811a7e13d0736f168bc2d55f35ddb70b6f6aeac1686c04df65",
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
