import assert from "node:assert/strict";
import test from "node:test";
import { SOLARIS_V01_ARENA } from "../../../src/content/arenas/solaris-v01.js";
import { buildNavigationNodes, findPath } from "../../../src/arena/pathfinding.js";
import { segmentClearForRadius } from "../../../src/arena/path-clearance.js";

test("direct paths avoid unnecessary waypoints", () => {
  assert.deepEqual(findPath(SOLARIS_V01_ARENA, { x: -50, y: 35 }, { x: 50, y: 35 }, 1.5), [{ x: 50, y: 35 }]);
});

test("blocked paths use deterministic stable waypoints", () => {
  const first = findPath(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 15, y: 0 }, 1.5);
  const second = findPath(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 15, y: 0 }, 1.5);
  assert.deepEqual(first, second);
  assert.ok(first !== undefined && first.length > 1);
  assert.deepEqual(buildNavigationNodes(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 15, y: 0 }, 1.5),
    buildNavigationNodes(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 15, y: 0 }, 1.5));
});

test("radius, not chassis label, controls edge legality", () => {
  const arena = {
    ...SOLARIS_V01_ARENA,
    width: 30,
    height: 20,
    spawns: [],
    obstacles: [
      { id: "top", shape: "rectangle" as const, minX: -2, minY: 1.7, maxX: 2, maxY: 10 },
      { id: "bottom", shape: "rectangle" as const, minX: -2, minY: -10, maxX: 2, maxY: -1.7 },
    ],
  };
  assert.equal(segmentClearForRadius(arena, { x: -10, y: 0 }, { x: 10, y: 0 }, 1.5), true);
  assert.equal(segmentClearForRadius(arena, { x: -10, y: 0 }, { x: 10, y: 0 }, 2.4), false);
});

test("invalid objectives are rejected rather than projected", () => {
  assert.equal(findPath(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 0, y: 0 }, 1.5), undefined);
  assert.equal(findPath(SOLARIS_V01_ARENA, { x: -15, y: 0 }, { x: 100, y: 0 }, 1.5), undefined);
});
