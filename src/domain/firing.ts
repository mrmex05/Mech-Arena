import type { AccuracyCalculation } from "../combat/accuracy.js";
import type { ThermalFireEvaluation } from "./heat.js";
import type {
  CombatantId,
  EquipmentDefinitionId,
  EquipmentInstanceId,
  WeaponGroupId,
} from "./ids.js";
import type { Vector2 } from "./vector.js";
import type { AttackMode } from "./weapon.js";

export interface ScriptedFiringRequest {
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponGroupId: WeaponGroupId;
}

export type WeaponEvaluationReason =
  | "ELIGIBLE"
  | "NON_OPERATIONAL"
  | "ON_COOLDOWN"
  | "BEYOND_HARD_RANGE"
  | "BELOW_MINIMUM_HIT_CHANCE";

export interface WeaponMemberEvaluation {
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly eligible: boolean;
  readonly reason: WeaponEvaluationReason;
  readonly readyTick: number;
  readonly accuracy?: AccuracyCalculation;
}

export type GroupEvaluationReason =
  | "ELIGIBLE"
  | "INVALID_ATTACKER"
  | "INVALID_TARGET"
  | "ATTACKER_NOT_ACTIVE"
  | "TARGET_NOT_ACTIVE"
  | "MISSING_POSITION"
  | "INVALID_GROUP"
  | "BLOCKED_LOS"
  | "NO_ELIGIBLE_WEAPONS"
  | "THERMALLY_ILLEGAL";

export interface WeaponGroupEvaluation {
  readonly accepted: boolean;
  readonly reason: GroupEvaluationReason;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponGroupId: WeaponGroupId;
  readonly distance?: number;
  readonly members: readonly WeaponMemberEvaluation[];
  readonly thermal?: ThermalFireEvaluation;
}

export interface FiringIntentWeapon {
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly definitionId: EquipmentDefinitionId;
  readonly cooldownTicks: number;
  readonly heat: number;
  readonly damage: number;
  readonly attackMode: AttackMode;
  readonly projectileSpeed?: number;
  readonly missileCount: number;
  readonly accuracy: AccuracyCalculation;
}

export interface FiringIntent {
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponGroupId: WeaponGroupId;
  readonly launchTick: number;
  readonly origin: Vector2;
  readonly targetPositionAtLaunch: Vector2;
  readonly rangeAtLaunch: number;
  readonly shooterSpeedAtLaunch: number;
  readonly targetSpeedAtLaunch: number;
  readonly weapons: readonly FiringIntentWeapon[];
  readonly projectedHeat: number;
}
