import assert from "node:assert/strict";
import test from "node:test";
import { canonicalJson } from "../../../src/core/canonical-json.js";
import { canonicalSha256 } from "../../../src/core/hashes.js";

test("canonical JSON sorts object keys and preserves array order", () => {
  const left = { z: [3, 2, 1], a: { beta: 2, alpha: 1 } };
  const right = { a: { alpha: 1, beta: 2 }, z: [3, 2, 1] };
  assert.equal(canonicalJson(left), '{"a":{"alpha":1,"beta":2},"z":[3,2,1]}');
  assert.equal(canonicalJson(left), canonicalJson(right));
  assert.equal(canonicalSha256(left), canonicalSha256(right));
});

test("canonical JSON rejects unsupported values", () => {
  assert.throws(() => canonicalJson({ invalid: undefined }));
  assert.throws(() => canonicalJson(Number.NaN));
  assert.throws(() => canonicalJson(Number.POSITIVE_INFINITY));
  assert.throws(() => canonicalJson(1n));
  assert.throws(() => canonicalJson(new Date()));
  const circular: { self?: unknown } = {};
  circular.self = circular;
  assert.throws(() => canonicalJson(circular));
});
