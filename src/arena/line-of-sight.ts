import type { ArenaDefinition } from "../domain/arena.js";
import type { Vector2 } from "../domain/vector.js";
import {
  centeredBounds,
  pointInBounds,
  pointInRectangle,
  segmentIntersectsRectangle,
} from "./geometry.js";

function validateEndpoint(
  label: string,
  point: Vector2,
  arena: ArenaDefinition,
): void {
  const bounds = centeredBounds(arena.width, arena.height);
  if (!pointInBounds(point, bounds)) {
    throw new Error(`${label} is outside arena bounds`);
  }
  const containingObstacle = arena.obstacles.find((obstacle) =>
    pointInRectangle(point, obstacle),
  );
  if (containingObstacle !== undefined) {
    throw new Error(`${label} lies in or on obstacle ${containingObstacle.id}`);
  }
}

export function hasDirectLineOfSight(
  arena: ArenaDefinition,
  source: Vector2,
  target: Vector2,
): boolean {
  validateEndpoint("source", source, arena);
  validateEndpoint("target", target, arena);
  return !arena.obstacles.some((obstacle) =>
    segmentIntersectsRectangle(source, target, obstacle),
  );
}
