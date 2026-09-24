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
  engagementEnvelope?: EngagementEnvelope;
  positioningMode?: "APPROACH" | "RETREAT" | "HOLD";
  lastPositioningTick?: number;
  fireControlDiagnostics?: FireControlDiagnostic[];
  search?: {
    readonly startedTick: number;
    objectiveCursor: number;
    objective?: Vector2;
  };
}

export interface EngagementEnvelope {
  readonly bestDistance: number;
  readonly preferredMinimum: number;
  readonly preferredMaximum: number;
  readonly peakUtility: number;
}

export interface FireControlDiagnostic {
  readonly tick: number;
  readonly weaponGroupId: string;
  readonly decision: "FIRE" | "HOLD";
  readonly reason: string;
  readonly finalHitChance?: number;
  readonly projectedHeat?: number;
  readonly withheldDueToHeat: boolean;
}
