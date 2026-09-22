import type { CombatantId, SpawnId } from "./ids.js";
import type { Vector2 } from "./vector.js";

export interface SpawnDefinition {
  readonly id: SpawnId;
  readonly position: Vector2;
  readonly facingRadians: number;
  readonly clearanceRadius: number;
}

export interface SpawnAssignment {
  readonly spawnId: SpawnId;
  readonly combatantId: CombatantId;
}
