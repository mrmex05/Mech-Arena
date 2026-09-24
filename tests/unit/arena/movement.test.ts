import assert from "node:assert/strict";
import test from "node:test";
import { canAdvanceToNextWaypoint, shortestSignedAngleDifference, turnToward } from "../../../src/arena/movement.js";
import { SOLARIS_V01_ARENA } from "../../../src/content/arenas/solaris-v01.js";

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

test("non-final waypoint advancement uses actual-position radius clearance", () => {
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, { x: -40, y: 30 }, { x: -30, y: 30 }, 2.4), true);

  const northWestShort = { x: -33.28014689372639, y: 22.408579107719586 };
  const northWestCorner = { x: -33.4, y: 22.46 };
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, northWestShort, { x: -34, y: -38 }, 2.4), false);
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, northWestCorner, { x: -34, y: -38 }, 2.4), true);

  const southEastShort = { x: 33.30606709190149, y: -22.42438623745548 };
  const southEastCorner = { x: 33.4, y: -22.46 };
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, southEastShort, { x: 34, y: 38 }, 2.4), false);
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, southEastCorner, { x: 34, y: 38 }, 2.4), true);
});

test("waypoint clearance respects the combatant radius", () => {
  const actual = { x: -10, y: 7 };
  const next = { x: 10, y: 7 };
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, actual, next, 0.5), true);
  assert.equal(canAdvanceToNextWaypoint(SOLARIS_V01_ARENA, actual, next, 1.5), false);
});
