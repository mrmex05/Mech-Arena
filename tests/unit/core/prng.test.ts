import assert from "node:assert/strict";
import test from "node:test";
import {
  DeterministicRng,
  expandSeedHex64,
  normalizeSeedHex64,
} from "../../../src/core/prng.js";

const vectors = [
  {
    seed: "0000000000000000",
    state: [2065550767, 3793791033, 2713282036, 1853398634],
    outputs: [
      3737715805, 2584255861, 2876756834, 3286328325, 1553311962,
      1625202774, 3260698944, 2754151956, 2651137455, 2503817145,
    ],
  },
  {
    seed: "0123456789abcdef",
    state: [2760878749, 360331271, 883019923, 3581104795],
    outputs: [
      1038917469, 3889024309, 3818883509, 328341858, 2220985983,
      3755725176, 1740713514, 3270032448, 1466569807, 2933150918,
    ],
  },
  {
    seed: "ffffffffffffffff",
    state: [459615264, 3839455607, 3690365641, 3919575143],
    outputs: [
      477689756, 2493998634, 555695776, 607808419, 61340979,
      301466976, 2478485284, 2565876330, 1807530946, 3941721013,
    ],
  },
] as const;

for (const vector of vectors) {
  test(`xoshiro128** published vector for ${vector.seed}`, () => {
    assert.deepEqual(expandSeedHex64(vector.seed), vector.state);
    const rng = new DeterministicRng(vector.seed);
    assert.deepEqual(
      vector.outputs.map(() => rng.nextUint32("published-test-vector")),
      vector.outputs,
    );
    assert.equal(rng.drawCount, vector.outputs.length);
  });
}

test("seed normalization is explicit and strict", () => {
  assert.equal(normalizeSeedHex64("0123456789ABCDEF"), "0123456789abcdef");
  assert.throws(() => normalizeSeedHex64("1234"));
  assert.throws(() => normalizeSeedHex64("not-a-hex-seed!!"));
});

test("snapshot and restore continue the exact stream", () => {
  const original = new DeterministicRng("0123456789abcdef");
  original.nextUint32("before-snapshot");
  original.nextUint32("before-snapshot");
  const restored = new DeterministicRng(original.snapshot());
  assert.equal(
    original.nextUint32("after-snapshot"),
    restored.nextUint32("after-snapshot"),
  );
  assert.deepEqual(original.snapshot(), restored.snapshot());
});

test("bounded integers remain in range with exact draw accounting", () => {
  const rng = new DeterministicRng("0000000000000000");
  const values = Array.from({ length: 100 }, () =>
    rng.nextIntExclusive(7, "bounded-test"),
  );
  assert.ok(values.every((value) => value >= 0 && value < 7));
  assert.ok(rng.drawCount >= 100);
});

test("Fisher-Yates shuffle is stable and consumes the expected draws", () => {
  const rng = new DeterministicRng("0123456789abcdef");
  const values = ["a", "b", "c", "d", "e", "f", "g", "h"];
  rng.shuffleInPlace(values, "shuffle-test");
  assert.deepEqual(values, ["b", "g", "a", "e", "d", "h", "c", "f"]);
  assert.equal(rng.drawCount, 7);
});

test("nextFloat01 consumes exactly one draw and is half-open", () => {
  const rng = new DeterministicRng("ffffffffffffffff");
  const value = rng.nextFloat01("float-test");
  assert.ok(value >= 0 && value < 1);
  assert.equal(rng.drawCount, 1);
});
