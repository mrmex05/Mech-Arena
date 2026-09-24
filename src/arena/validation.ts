import type {
  ArenaDefinition,
  RectangleObstacleDefinition,
} from "../domain/arena.js";
import type { SpawnDefinition } from "../domain/spawn.js";
import {
  GEOMETRY_EPSILON,
  assertFiniteNumber,
  assertFiniteVector,
  centeredBounds,
  circleOverlapsRectangle,
  circleWithinBounds,
  distance,
  normalizeAngleRadians,
} from "./geometry.js";

export class ArenaValidationError extends Error {
  public constructor(public readonly problems: readonly string[]) {
    super(`Invalid arena:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    this.name = "ArenaValidationError";
  }
}

function captureProblem(problems: string[], operation: () => void): void {
  try {
    operation();
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
}

export function validateRectangleDefinition(
  rectangle: RectangleObstacleDefinition,
): void {
  if (rectangle.id.length === 0) {
    throw new Error("Obstacle ID must not be empty");
  }
  if (rectangle.shape !== "rectangle") {
    throw new Error(`${rectangle.id} has unsupported obstacle shape`);
  }
  for (const [name, value] of [
    ["minX", rectangle.minX],
    ["minY", rectangle.minY],
    ["maxX", rectangle.maxX],
    ["maxY", rectangle.maxY],
  ] as const) {
    assertFiniteNumber(value, `${rectangle.id}.${name}`);
  }
  if (rectangle.minX >= rectangle.maxX) {
    throw new Error(`${rectangle.id} has inverted or zero-width X coordinates`);
  }
  if (rectangle.minY >= rectangle.maxY) {
    throw new Error(`${rectangle.id} has inverted or zero-height Y coordinates`);
  }
}

function validateSpawnShape(spawn: SpawnDefinition): void {
  if (spawn.id.length === 0) {
    throw new Error("Spawn ID must not be empty");
  }
  assertFiniteVector(spawn.position, `${spawn.id}.position`);
  assertFiniteNumber(spawn.facingRadians, `${spawn.id}.facingRadians`);
  assertFiniteNumber(spawn.clearanceRadius, `${spawn.id}.clearanceRadius`);
  if (spawn.clearanceRadius <= 0) {
    throw new Error(`${spawn.id} clearance radius must be positive`);
  }
  normalizeAngleRadians(spawn.facingRadians);
}

export function validateArenaDefinition(
  arena: ArenaDefinition,
  largestCollisionRadius: number,
  expectedSpawnCount = 8,
): void {
  const problems: string[] = [];
  if (arena.id.length === 0) problems.push("Arena ID must not be empty");
  if (arena.version.length === 0) problems.push("Arena version must not be empty");
  captureProblem(problems, () => assertFiniteNumber(arena.width, "arena.width"));
  captureProblem(problems, () => assertFiniteNumber(arena.height, "arena.height"));
  captureProblem(problems, () =>
    assertFiniteNumber(largestCollisionRadius, "largestCollisionRadius"),
  );
  if (arena.width <= 0 || arena.height <= 0) {
    problems.push("Arena dimensions must be positive");
  }
  if (largestCollisionRadius < 0) {
    problems.push("Largest collision radius must be non-negative");
  }

  let bounds;
  try {
    bounds = centeredBounds(arena.width, arena.height);
  } catch {
    if (problems.length > 0) throw new ArenaValidationError(problems);
    throw new ArenaValidationError(["Arena bounds are invalid"]);
  }

  const obstacleIds = new Set<string>();
  const validObstacles: RectangleObstacleDefinition[] = [];
  for (const obstacle of arena.obstacles) {
    if (obstacleIds.has(obstacle.id)) {
      problems.push(`Duplicate obstacle ID: ${obstacle.id}`);
    }
    obstacleIds.add(obstacle.id);
    try {
      validateRectangleDefinition(obstacle);
      if (
        obstacle.minX < bounds.minX - GEOMETRY_EPSILON ||
        obstacle.maxX > bounds.maxX + GEOMETRY_EPSILON ||
        obstacle.minY < bounds.minY - GEOMETRY_EPSILON ||
        obstacle.maxY > bounds.maxY + GEOMETRY_EPSILON
      ) {
        problems.push(`${obstacle.id} lies outside arena bounds`);
      } else {
        validObstacles.push(obstacle);
      }
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (arena.spawns.length !== expectedSpawnCount) {
    problems.push(`Arena requires exactly ${expectedSpawnCount} spawns, received ${arena.spawns.length}`);
  }
  const spawnIds = new Set<string>();
  const structurallyValidSpawns: SpawnDefinition[] = [];
  for (const spawn of arena.spawns) {
    if (spawnIds.has(spawn.id)) {
      problems.push(`Duplicate spawn ID: ${spawn.id}`);
    }
    spawnIds.add(spawn.id);
    try {
      validateSpawnShape(spawn);
      structurallyValidSpawns.push(spawn);
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
      continue;
    }
    if (spawn.clearanceRadius + GEOMETRY_EPSILON < largestCollisionRadius) {
      problems.push(
        `${spawn.id} clearance ${spawn.clearanceRadius} is smaller than largest collision radius ${largestCollisionRadius}`,
      );
    }
    if (!circleWithinBounds(spawn.position, spawn.clearanceRadius, bounds)) {
      problems.push(`${spawn.id} lacks required arena-boundary clearance`);
    }
    for (const obstacle of validObstacles) {
      if (circleOverlapsRectangle(spawn.position, spawn.clearanceRadius, obstacle)) {
        problems.push(`${spawn.id} clearance overlaps obstacle ${obstacle.id}`);
      }
    }

    const inward = { x: -spawn.position.x, y: -spawn.position.y };
    const inwardLength = Math.hypot(inward.x, inward.y);
    if (inwardLength <= GEOMETRY_EPSILON) {
      problems.push(`${spawn.id} cannot be at arena center`);
    } else {
      const heading = {
        x: Math.cos(spawn.facingRadians),
        y: Math.sin(spawn.facingRadians),
      };
      const inwardAlignment =
        (heading.x * inward.x + heading.y * inward.y) / inwardLength;
      if (inwardAlignment < 0.5 - GEOMETRY_EPSILON) {
        problems.push(`${spawn.id} does not face generally inward`);
      }
    }
  }

  for (let left = 0; left < structurallyValidSpawns.length; left += 1) {
    for (let right = left + 1; right < structurallyValidSpawns.length; right += 1) {
      const leftSpawn = structurallyValidSpawns[left]!;
      const rightSpawn = structurallyValidSpawns[right]!;
      if (
        distance(leftSpawn.position, rightSpawn.position) <=
        leftSpawn.clearanceRadius + rightSpawn.clearanceRadius + GEOMETRY_EPSILON
      ) {
        problems.push(`${leftSpawn.id} clearance overlaps ${rightSpawn.id}`);
      }
    }
  }

  if (problems.length > 0) {
    throw new ArenaValidationError(problems);
  }
}
