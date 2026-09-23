import type { ArenaDefinition, RectangleObstacleDefinition } from "../domain/arena.js";
import type { Vector2 } from "../domain/vector.js";
import {
  GEOMETRY_EPSILON,
  centeredBounds,
  circleOverlapsRectangle,
  circleWithinBounds,
  segmentIntersectsRectangle,
} from "./geometry.js";

export function expandRectangle(
  rectangle: RectangleObstacleDefinition,
  amount: number,
): RectangleObstacleDefinition {
  return {
    ...rectangle,
    minX: rectangle.minX - amount,
    minY: rectangle.minY - amount,
    maxX: rectangle.maxX + amount,
    maxY: rectangle.maxY + amount,
  };
}

export function positionValidForRadius(
  arena: ArenaDefinition,
  position: Vector2,
  radius: number,
): boolean {
  if (!circleWithinBounds(position, radius, centeredBounds(arena.width, arena.height))) {
    return false;
  }
  return !arena.obstacles.some((obstacle) =>
    circleOverlapsRectangle(position, radius, obstacle),
  );
}

export function segmentClearForRadius(
  arena: ArenaDefinition,
  start: Vector2,
  end: Vector2,
  radius: number,
): boolean {
  if (!positionValidForRadius(arena, start, radius) || !positionValidForRadius(arena, end, radius)) {
    return false;
  }
  return !arena.obstacles.some((obstacle) =>
    segmentIntersectsRectangle(
      start,
      end,
      expandRectangle(obstacle, radius + GEOMETRY_EPSILON),
      0,
    ),
  );
}
