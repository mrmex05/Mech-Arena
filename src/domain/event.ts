import type { CombatantId, MatchId, SpawnId } from "./ids.js";
import type { Vector2 } from "./vector.js";

export type GameEventType =
  | "MATCH_STARTED"
  | "MATCH_STATE_CHANGED"
  | "SPAWN_ASSIGNED"
  | "COMBATANT_ACTIVATED"
  | "TARGET_SELECTED"
  | "TARGET_LOST"
  | "MOVEMENT_INTENT_CHANGED"
  | "PATHFINDING_FAILED"
  | "WEAPON_GROUP_FIRED"
  | "PROJECTILE_LAUNCHED"
  | "ATTACK_HIT"
  | "ATTACK_MISSED"
  | "ARMOR_DAMAGED"
  | "STRUCTURE_DAMAGED"
  | "HEAT_STATE_CHANGED"
  | "MECH_DESTROYED"
  | "MATCH_ESCALATED"
  | "MATCH_FINISHED";

export interface GameEvent<TPayload = Readonly<Record<string, unknown>>> {
  readonly schemaVersion: string;
  readonly matchId: MatchId;
  readonly tick: number;
  readonly sequence: number;
  readonly type: GameEventType;
  readonly payload: TPayload;
}

export interface MatchStartedPayload {
  readonly seed: string;
  readonly combatantIds: readonly CombatantId[];
}

export interface MatchStateChangedPayload {
  readonly from: string;
  readonly to: string;
}

export interface SpawnAssignedPayload {
  readonly combatantId: CombatantId;
  readonly spawnId: SpawnId;
  readonly position: Vector2;
  readonly facingRadians: number;
}

export interface CombatantActivatedPayload {
  readonly combatantId: CombatantId;
  readonly activationTick: number;
}

export interface HeatStateChangedPayload {
  readonly combatantId: CombatantId;
  readonly from: "NORMAL" | "HOT" | "CRITICAL";
  readonly to: "NORMAL" | "HOT" | "CRITICAL";
  readonly currentHeat: number;
  readonly heatCapacity: number;
}

export interface MatchFinishedPayload {
  readonly reason: "LAST_OPERATIONAL" | "HARD_TIMEOUT" | "NO_OPERATIONAL_SURVIVOR";
  readonly winnerId?: CombatantId;
}
