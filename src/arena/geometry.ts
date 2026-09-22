import type { RectangleObstacleDefinition } from "../domain/arena.js";
import type { Vector2 } from "../domain/vector.js";

export const SCALAR_EPSILON = 1e-9;
export const GEOMETRY_EPSILON = 1e-7;

export interface CenteredBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function assertFiniteNumber(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be finite`);
  }
}

export function assertFiniteVector(point: Vector2, label = "point"): void {
  assertFiniteNumber(point.x, `${label}.x`);
  assertFiniteNumber(point.y, `${label}.y`);
}

export function centeredBounds(width: number, height: number): CenteredBounds {
  assertFiniteNumber(width, "width");
  assertFiniteNumber(height, "height");
  if (width <= 0 || height <= 0) {
    throw new Error("Bounds dimensions must be positive");
  }
  return {
    minX: -width / 2,
    minY: -height / 2,
    maxX: width / 2,
    maxY: height / 2,
  };
}

export function distanceSquared(left: Vector2, right: Vector2): number {
  assertFiniteVector(left, "left");
  assertFiniteVector(right, "right");
  const deltaX = right.x - left.x;
  const deltaY = right.y - left.y;
  return deltaX * deltaX + deltaY * deltaY;
}

export function distance(left: Vector2, right: Vector2): number {
  return Math.sqrt(distanceSquared(left, right));
}

export function pointInBounds(
  point: Vector2,
  bounds: CenteredBounds,
  epsilon = GEOMETRY_EPSILON,
): boolean {
  assertFiniteVector(point);
  assertFiniteNumber(epsilon, "epsilon");
  return (
    point.x >= bounds.minX - epsilon &&
    point.x <= bounds.maxX + epsilon &&
    point.y >= bounds.minY - epsilon &&
    point.y <= bounds.maxY + epsilon
  );
}

export function circleWithinBounds(
  center: Vector2,
  radius: number,
  bounds: CenteredBounds,
  epsilon = GEOMETRY_EPSILON,
): boolean {
  assertFiniteVector(center, "center");
  assertFiniteNumber(radius, "radius");
  if (radius < 0) {
    throw new Error("Circle radius must be non-negative");
  }
  return (
    center.x - radius >= bounds.minX - epsilon &&
    center.x + radius <= bounds.maxX + epsilon &&
    center.y - radius >= bounds.minY - epsilon &&
    center.y + radius <= bounds.maxY + epsilon
  );
}

export function pointInRectangle(
  point: Vector2,
  rectangle: RectangleObstacleDefinition,
  epsilon = GEOMETRY_EPSILON,
): boolean {
  assertFiniteVector(point);
  return (
    point.x >= rectangle.minX - epsilon &&
    point.x <= rectangle.maxX + epsilon &&
    point.y >= rectangle.minY - epsilon &&
    point.y <= rectangle.maxY + epsilon
  );
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

export function circleOverlapsRectangle(
  center: Vector2,
  radius: number,
  rectangle: RectangleObstacleDefinition,
  epsilon = GEOMETRY_EPSILON,
): boolean {
  assertFiniteVector(center, "center");
  assertFiniteNumber(radius, "radius");
  if (radius < 0) {
    throw new Error("Circle radius must be non-negative");
  }
  const nearest = {
    x: clamp(center.x, rectangle.minX, rectangle.maxX),
    y: clamp(center.y, rectangle.minY, rectangle.maxY),
  };
  const effectiveRadius = radius + epsilon;
  return distanceSquared(center, nearest) <= effectiveRadius * effectiveRadius;
}

export function segmentIntersectsRectangle(
  start: Vector2,
  end: Vector2,
  rectangle: RectangleObstacleDefinition,
  epsilon = GEOMETRY_EPSILON,
): boolean {
  assertFiniteVector(start, "start");
  assertFiniteVector(end, "end");
  const minX = rectangle.minX - epsilon;
  const minY = rectangle.minY - epsilon;
  const maxX = rectangle.maxX + epsilon;
  const maxY = rectangle.maxY + epsilon;
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  let entry = 0;
  let exit = 1;

  const clip = (direction: number, originOffset: number): boolean => {
    if (Math.abs(direction) <= SCALAR_EPSILON) {
      return originOffset >= 0;
    }
    const ratio = originOffset / direction;
    if (direction < 0) {
      if (ratio > exit) return false;
      if (ratio > entry) entry = ratio;
    } else {
      if (ratio < entry) return false;
      if (ratio < exit) exit = ratio;
    }
    return true;
  };

  return (
    clip(-deltaX, start.x - minX) &&
    clip(deltaX, maxX - start.x) &&
    clip(-deltaY, start.y - minY) &&
    clip(deltaY, maxY - start.y) &&
    entry <= exit + SCALAR_EPSILON
  );
}

export function normalizeAngleRadians(angle: number): number {
  assertFiniteNumber(angle, "angle");
  const fullTurn = Math.PI * 2;
  const normalized = ((angle + Math.PI) % fullTurn + fullTurn) % fullTurn - Math.PI;
  return Math.abs(normalized) <= SCALAR_EPSILON ? 0 : normalized;
}
