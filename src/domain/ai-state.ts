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

export interface IncomingThreatEvidence {
  readonly attackerId: CombatantId;
  lastAttackTick: number;
  expiresTick: number;
}

export type TargetDecisionReason =
  | "INITIAL_ACQUISITION"
  | "ORDINARY_REPLACEMENT"
  | "CURRENT_TARGET_INVALID"
  | "IMMEDIATE_THREAT_OVERRIDE"
  | "NO_VALID_TARGET";

export interface BalancedAiState {
  readonly doctrine: "BALANCED";
  currentTargetId?: CombatantId;
  commitmentStartedTick?: number;
  nextDecisionTick: number;
  movementObjective?: Vector2;
  targetMemories: TargetMemory[];
  incomingThreats: IncomingThreatEvidence[];
  lastProcessedThreatEventSequence: number;
  threatOverrideCooldownUntilTick: number;
  lastDecisionReason?: TargetDecisionReason;
}
