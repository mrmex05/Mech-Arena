import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceScheduledTick,
  secondsToTicks,
} from "../../../src/core/time.js";

test("current 60 Hz values convert exactly to ticks", () => {
  assert.equal(secondsToTicks(0.25, 60), 15);
  assert.equal(secondsToTicks(1, 60), 60);
  assert.equal(secondsToTicks(2, 60), 120);
  assert.equal(secondsToTicks(4, 60), 240);
  assert.equal(secondsToTicks(5, 60), 300);
  assert.equal(secondsToTicks(6, 60), 360);
  assert.equal(secondsToTicks(120, 60), 7200);
  assert.equal(secondsToTicks(180, 60), 10800);
});

test("schedules advance from the prior scheduled tick", () => {
  let scheduled = 10;
  for (let count = 0; count < 4; count += 1) {
    scheduled = advanceScheduledTick(scheduled, 15);
  }
  assert.equal(scheduled, 70);
});

test("invalid time values are rejected", () => {
  assert.throws(() => secondsToTicks(-1, 60));
  assert.throws(() => secondsToTicks(0.001, 60));
  assert.throws(() => secondsToTicks(1, 0));
});
