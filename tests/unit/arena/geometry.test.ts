import assert from "node:assert/strict";
import test from "node:test";
import {
  GEOMETRY_EPSILON,
  centeredBounds,
  circleOverlapsRectangle,
  circleWithinBounds,
  distance,
  distanceSquared,
  normalizeAngleRadians,
  pointInBounds,
  pointInRectangle,
  segmentIntersectsRectangle,
} from "../../../src/arena/geometry.js";
import type { RectangleObstacleDefinition } from "../../../src/domain/arena.js";

const rectangle: RectangleObstacleDefinition = {
  id: "test-rectangle",
  shape: "rectangle",
  minX: -1,
  minY: -1,
  maxX: 1,
  maxY: 1,
};

test("distance helpers are deterministic and reject non-finite input", () => {
  assert.equal(distanceSquared({ x: 0, y: 0 }, { x: 3, y: 4 }), 25);
  assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.throws(() => distance({ x: Number.NaN, y: 0 }, { x: 0, y: 0 }));
});

test("centered bounds include their edge and enforce circle clearance", () => {
  const bounds = centeredBounds(120, 90);
  assert.deepEqual(bounds, { minX: -60, minY: -45, maxX: 60, maxY: 45 });
  assert.equal(pointInBounds({ x: 60, y: 45 }, bounds), true);
  assert.equal(pointInBounds({ x: 60 + GEOMETRY_EPSILON * 2, y: 0 }, bounds), false);
  assert.equal(circleWithinBounds({ x: 57, y: 0 }, 3, bounds), true);
  assert.equal(circleWithinBounds({ x: 58, y: 0 }, 3, bounds), false);
});

test("rectangle and circle contact is treated as overlap", () => {
  assert.equal(pointInRectangle({ x: 1, y: 0 }, rectangle), true);
  assert.equal(pointInRectangle({ x: 1 + GEOMETRY_EPSILON * 2, y: 0 }, rectangle), false);
  assert.equal(circleOverlapsRectangle({ x: 2, y: 0 }, 1, rectangle), true);
  assert.equal(
    circleOverlapsRectangle(
      { x: 2 + GEOMETRY_EPSILON * 2, y: 0 },
      1,
      rectangle,
    ),
    false,
  );
});

test("segment intersection blocks crossings, edges, and corner tangencies", () => {
  assert.equal(
    segmentIntersectsRectangle({ x: -2, y: 0 }, { x: 2, y: 0 }, rectangle),
    true,
  );
  assert.equal(
    segmentIntersectsRectangle({ x: -2, y: 2 }, { x: 2, y: 2 }, rectangle),
    false,
  );
  assert.equal(
    segmentIntersectsRectangle({ x: -2, y: 1 }, { x: 2, y: 1 }, rectangle),
    true,
  );
  assert.equal(
    segmentIntersectsRectangle({ x: -2, y: 2 }, { x: -1, y: 1 }, rectangle),
    true,
  );
  assert.equal(
    segmentIntersectsRectangle(
      { x: -2, y: 1 + GEOMETRY_EPSILON * 2 },
      { x: 2, y: 1 + GEOMETRY_EPSILON * 2 },
      rectangle,
    ),
    false,
  );
});

test("angle normalization uses the half-open -pi to pi interval", () => {
  assert.equal(normalizeAngleRadians(0), 0);
  assert.equal(normalizeAngleRadians(Math.PI), -Math.PI);
  assert.ok(Math.abs(normalizeAngleRadians(Math.PI * 3) + Math.PI) < 1e-12);
  assert.throws(() => normalizeAngleRadians(Number.POSITIVE_INFINITY));
});
