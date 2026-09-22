import type {
  EquipmentDefinitionId,
  EquipmentInstanceId,
} from "./ids.js";

export interface EquipmentDefinitionBase {
  readonly id: EquipmentDefinitionId;
  readonly kind: string;
  readonly name: string;
  readonly equipmentCapacity: number;
}

export interface EquipmentInstance {
  readonly id: EquipmentInstanceId;
  readonly definitionId: EquipmentDefinitionId;
  operational: boolean;
}
