import type { EquipmentInstanceId, WeaponGroupId } from "./ids.js";

export interface WeaponGroupDefinition {
  readonly id: WeaponGroupId;
  readonly name: string;
  readonly memberInstanceIds: readonly EquipmentInstanceId[];
}

export interface WeaponGroupState {
  readonly id: WeaponGroupId;
  readonly memberInstanceIds: readonly EquipmentInstanceId[];
}
