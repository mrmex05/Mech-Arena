import type { CombatantId } from "./ids.js";
import type { Vector2 } from "./vector.js";

export type DoctrineId = "BALANCED";

export interface TargetMemory {
  readonly targetId: CombatantId;
  lastKnownPosition: Vector2;
  lastKnownVelocity: Vector2;
  lastVisibleTick: number;
  expiresTick: number;
}

export interface BalancedAiState {
  readonly doctrine: "BALANCED";
  currentTargetId?: CombatantId;
  commitmentStartedTick?: number;
  nextDecisionTick: number;
  movementObjective?: Vector2;
  targetMemories: TargetMemory[];
}
