import type { ArenaId } from "./ids.js";
import type { SpawnDefinition } from "./spawn.js";

export interface ArenaDefinition {
  readonly id: ArenaId;
  readonly version: string;
  readonly width: number;
  readonly height: number;
  readonly spawns: readonly SpawnDefinition[];
  readonly obstacles: readonly unknown[];
}
