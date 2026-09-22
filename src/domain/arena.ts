import type { ArenaId } from "./ids.js";
import type { SpawnDefinition } from "./spawn.js";
import type { Vector2 } from "./vector.js";

export interface RectangleObstacleDefinition {
  readonly id: string;
  readonly shape: "rectangle";
  readonly center: Vector2;
  readonly width: number;
  readonly height: number;
}

export interface PolygonObstacleDefinition {
  readonly id: string;
  readonly shape: "polygon";
  readonly vertices: readonly Vector2[];
}

export type StaticObstacleDefinition =
  | RectangleObstacleDefinition
  | PolygonObstacleDefinition;

export interface ArenaDefinition {
  readonly id: ArenaId;
  readonly version: string;
  readonly width: number;
  readonly height: number;
  readonly spawns: readonly SpawnDefinition[];
  readonly obstacles: readonly StaticObstacleDefinition[];
}
