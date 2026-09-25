import type { BalancedAiState, DoctrineId } from "./ai-state.js";
import type { ChassisDefinition } from "./chassis.js";
import type { EquipmentDefinitionBase } from "./equipment.js";
import type { EquipmentInstance } from "./equipment.js";
import type { CombatantHeatState } from "./heat.js";
import type {
  BuildDefinitionId,
  ChassisDefinitionId,
  CombatantId,
  EquipmentDefinitionId,
  EquipmentInstanceId,
  SpawnId,
  WeaponGroupId,
} from "./ids.js";
import type { MutableVector2 } from "./vector.js";
import type { NavigationState } from "./navigation.js";
import type { WeaponGroupState } from "./weapon-group.js";
import type { WeaponInstance } from "./weapon.js";
import type { DirectionalArmor } from "./armor.js";

export interface BuildEquipmentSlot {
  readonly slotId: string;
  readonly equipmentDefinitionId: EquipmentDefinitionId;
}

export interface BuildWeaponGroup {
  readonly id: string;
  readonly name: string;
  readonly memberSlotIds: readonly string[];
}

export interface BuildDefinition {
  readonly id: BuildDefinitionId;
  readonly name: string;
  readonly chassisDefinitionId: ChassisDefinitionId;
  readonly equipment: readonly BuildEquipmentSlot[];
  readonly weaponGroups: readonly BuildWeaponGroup[];
}

export interface CombatantConfiguration {
  readonly id: CombatantId;
  readonly buildDefinitionId: BuildDefinitionId;
  readonly chassisDefinitionId: ChassisDefinitionId;
  readonly chassis: ChassisDefinition;
  readonly doctrine: DoctrineId;
  readonly equipment: readonly {
    readonly instanceId: EquipmentInstanceId;
    readonly definitionId: EquipmentDefinitionId;
    readonly definition: EquipmentDefinitionBase;
    readonly slotId: string;
  }[];
  readonly weaponGroups: readonly {
    readonly id: WeaponGroupId;
    readonly name: string;
    readonly memberInstanceIds: readonly EquipmentInstanceId[];
  }[];
}

export type CombatantLifecycle = "DEPLOYED" | "ACTIVE" | "DESTROYED";

export interface CombatantState {
  readonly id: CombatantId;
  readonly configuration: CombatantConfiguration;
  spawnId?: SpawnId;
  lifecycle: CombatantLifecycle;
  activationTick?: number;
  position?: MutableVector2;
  velocity?: MutableVector2;
  facingRadians?: number;
  armorSections: DirectionalArmor;
  structure: number;
  heat: CombatantHeatState;
  equipment: (EquipmentInstance | WeaponInstance)[];
  weaponGroups: WeaponGroupState[];
  ai: BalancedAiState;
  destructionTick?: number;
  destructionEventSequence?: number;
  destroyedById?: CombatantId;
  simultaneousEliminationGroupId?: string;
  placement?: number;
  kos: number;
  navigation?: NavigationState;
}
