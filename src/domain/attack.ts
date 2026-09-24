import type {
  AttackId,
  CombatantId,
  EquipmentInstanceId,
  ProjectileId,
  WeaponGroupId,
} from "./ids.js";
import type { Vector2 } from "./vector.js";

export type AttackStatus = "IN_FLIGHT" | "RESOLVED";
export type AttackResult = "HIT" | "MISS";

export interface AttackState {
  readonly id: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly weaponGroupId: WeaponGroupId;
  readonly launchTick: number;
  readonly resolutionTick: number;
  readonly attackMode: "INSTANT" | "PROJECTILE";
  readonly origin: Vector2;
  readonly targetPositionAtLaunch: Vector2;
  readonly rangeAtLaunch: number;
  readonly shooterSpeedAtLaunch: number;
  readonly targetSpeedAtLaunch: number;
  readonly rangeEffectiveness: number;
  readonly finalHitChance: number;
  readonly hitRoll: number;
  readonly result: AttackResult;
  readonly missileOrdinal?: number;
  readonly missileCount?: number;
  readonly potentialDamage: number;
  status: AttackStatus;
}

export interface ProjectileState {
  readonly id: ProjectileId;
  readonly attackId: AttackId;
  readonly launchTick: number;
  readonly resolutionTick: number;
  readonly origin: Vector2;
  readonly targetPositionAtLaunch: Vector2;
  position: Vector2;
  status: AttackStatus;
}
