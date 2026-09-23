import assert from "node:assert/strict";
import test from "node:test";
import { shortestSignedAngleDifference, turnToward } from "../../../src/arena/movement.js";

test("turning uses the shortest normalized angular path", () => {
  const from = Math.PI - 0.01;
  const to = -Math.PI + 0.01;
  assert.ok(Math.abs(shortestSignedAngleDifference(from, to) - 0.02) < 1e-12);
  assert.ok(Math.abs(turnToward(from, to, 0.005) - (from + 0.005)) < 1e-12);
});

test("turning never exceeds its supplied per-tick limit", () => {
  assert.ok(Math.abs(turnToward(0, Math.PI, 0.1) + 0.1) < 1e-12);
  assert.ok(turnToward(0, 0.05, 0.1) - 0.05 < 1e-12);
});
