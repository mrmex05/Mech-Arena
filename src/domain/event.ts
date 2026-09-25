import type { CombatantId, MatchId, SpawnId } from "./ids.js";
import type { Vector2 } from "./vector.js";
import type { AttackId, EquipmentInstanceId, ProjectileId, WeaponGroupId } from "./ids.js";
import type { ArmorFacing } from "./armor.js";

export type GameEventType =
  | "MATCH_STARTED"
  | "MATCH_STATE_CHANGED"
  | "SPAWN_ASSIGNED"
  | "COMBATANT_ACTIVATED"
  | "TARGET_SELECTED"
  | "TARGET_LOST"
  | "SEARCH_STARTED"
  | "SEARCH_OBJECTIVE_SELECTED"
  | "SEARCH_OBJECTIVE_REACHED"
  | "SEARCH_ENDED"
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

export interface TargetSelectedPayload {
  readonly combatantId: CombatantId;
  readonly targetId: CombatantId;
  readonly previousTargetId?: CombatantId;
  readonly reason: "INITIAL_ACQUISITION" | "ORDINARY_REPLACEMENT" | "CURRENT_TARGET_INVALID" | "IMMEDIATE_THREAT_OVERRIDE";
  readonly commitmentStartedTick: number;
}

export interface TargetLostPayload {
  readonly combatantId: CombatantId;
  readonly targetId: CombatantId;
  readonly reason: "DESTROYED" | "UNREACHABLE" | "MEMORY_EXPIRED";
}

export interface SearchStartedPayload { readonly combatantId: CombatantId; readonly enemyCount: number; }
export interface SearchObjectivePayload { readonly combatantId: CombatantId; readonly objective: Vector2; readonly objectiveCursor: number; }
export interface SearchEndedPayload { readonly combatantId: CombatantId; readonly reason: "TARGET_REACQUIRED"; readonly durationTicks: number; }

export interface HeatStateChangedPayload {
  readonly combatantId: CombatantId;
  readonly from: "NORMAL" | "HOT" | "CRITICAL";
  readonly to: "NORMAL" | "HOT" | "CRITICAL";
  readonly currentHeat: number;
  readonly heatCapacity: number;
}

export interface WeaponGroupFiredPayload {
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponGroupId: WeaponGroupId;
  readonly weaponInstanceIds: readonly EquipmentInstanceId[];
  readonly heatGenerated: number;
  readonly attackCount: number;
}

export interface ProjectileLaunchedPayload {
  readonly projectileId: ProjectileId;
  readonly attackId: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly launchTick: number;
  readonly resolutionTick: number;
  readonly origin: Vector2;
  readonly targetPositionAtLaunch: Vector2;
}

export interface AttackResolvedPayload {
  readonly attackId: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly weaponGroupId: WeaponGroupId;
  readonly missileOrdinal?: number;
  readonly missileCount?: number;
  readonly potentialDamage: number;
  readonly hitRoll: number;
  readonly finalHitChance: number;
  readonly facing?: ArmorFacing;
}

export interface ArmorDamagedPayload {
  readonly attackId: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly amountApplied: number;
  readonly facing: ArmorFacing;
  readonly armorBefore: number;
  readonly armorAfter: number;
  readonly overflowToStructure: number;
}

export interface StructureDamagedPayload {
  readonly attackId: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly amountApplied: number;
  readonly facing: ArmorFacing;
  readonly structureBefore: number;
  readonly structureAfter: number;
  readonly overkill: number;
}

export interface MechDestroyedPayload {
  readonly combatantId: CombatantId;
  readonly creditedAttackerId: CombatantId;
  readonly attackId: AttackId;
  readonly destructionTick: number;
  readonly destructionEventSequence: number;
  readonly simultaneousEliminationGroupId: string;
  readonly placement: number;
  readonly lethalFacing: ArmorFacing;
}

export interface MatchFinishedPayload {
  readonly reason: "COMBAT_VICTORY" | "ZERO_SURVIVOR" | "HARD_TIMEOUT";
  readonly winnerId?: CombatantId;
}
