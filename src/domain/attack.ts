import type {
  AttackId,
  CombatantId,
  EquipmentInstanceId,
  ProjectileId,
  WeaponGroupId,
} from "./ids.js";
import type { Vector2 } from "./vector.js";

export type AttackStatus = "IN_FLIGHT" | "RESOLVED";

export interface AttackState {
  readonly id: AttackId;
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  readonly weaponInstanceId: EquipmentInstanceId;
  readonly weaponGroupId: WeaponGroupId;
  readonly launchTick: number;
  readonly resolutionTick: number;
  status: AttackStatus;
}

export interface ProjectileState {
  readonly id: ProjectileId;
  readonly attackId: AttackId;
  position: Vector2;
  velocity: Vector2;
}
