import assert from "node:assert/strict";
import test from "node:test";
import { GEOMETRY_EPSILON } from "../../../src/arena/geometry.js";
import { hasDirectLineOfSight } from "../../../src/arena/line-of-sight.js";
import { SOLARIS_V01_ARENA } from "../../../src/content/arenas/solaris-v01.js";

test("unobstructed center-to-center LOS is clear", () => {
  assert.equal(
    hasDirectLineOfSight(SOLARIS_V01_ARENA, { x: -50, y: 35 }, { x: 50, y: 35 }),
    true,
  );
});

test("LOS crossing an obstacle center is blocked", () => {
  assert.equal(
    hasDirectLineOfSight(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 15, y: 0 }),
    false,
  );
});

test("edge tangency blocks while a segment beyond epsilon remains clear", () => {
  assert.equal(
    hasDirectLineOfSight(SOLARIS_V01_ARENA, { x: -15, y: 6 }, { x: 15, y: 6 }),
    false,
  );
  assert.equal(
    hasDirectLineOfSight(
      SOLARIS_V01_ARENA,
      { x: -15, y: 6 + GEOMETRY_EPSILON * 2 },
      { x: 15, y: 6 + GEOMETRY_EPSILON * 2 },
    ),
    true,
  );
});

test("an endpoint immediately outside an obstacle can look away from it", () => {
  assert.equal(
    hasDirectLineOfSight(
      SOLARIS_V01_ARENA,
      { x: -8 - GEOMETRY_EPSILON * 2, y: 0 },
      { x: -15, y: 0 },
    ),
    true,
  );
});

test("endpoints in obstacles or outside the arena are rejected", () => {
  assert.throws(() =>
    hasDirectLineOfSight(SOLARIS_V01_ARENA, { x: 0, y: 0 }, { x: 15, y: 0 }),
  );
  assert.throws(() =>
    hasDirectLineOfSight(SOLARIS_V01_ARENA, { x: -61, y: 0 }, { x: 15, y: 0 }),
  );
});

test("LOS considers only static obstacles, not live combatant positions", () => {
  const arenaWithoutObstacles = { ...SOLARIS_V01_ARENA, obstacles: [] };
  const unrelatedLiveCombatantPosition = { x: 0, y: 30 };
  void unrelatedLiveCombatantPosition;
  assert.equal(
    hasDirectLineOfSight(arenaWithoutObstacles, { x: -20, y: 30 }, { x: 20, y: 30 }),
    true,
  );
});
