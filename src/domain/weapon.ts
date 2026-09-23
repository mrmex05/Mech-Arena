import type {
  EquipmentDefinitionBase,
  EquipmentInstance,
} from "./equipment.js";

export type WeaponRole =
  | "medium-general"
  | "medium-long-low-heat"
  | "short-burst"
  | "long-pressure"
  | "medium-long-high-heat";

export type WeaponResolutionKind = "single" | "partial-volley";

export interface RangeProfilePoint {
  readonly distance: number;
  readonly effectiveness: number;
}

export interface RangeProfile {
  readonly distanceScale: "world-units-v01";
  readonly points: readonly RangeProfilePoint[];
  readonly hardMaximum?: number;
}

export interface WeaponDefinition extends EquipmentDefinitionBase {
  readonly kind: "weapon";
  readonly damage: number;
  readonly cooldownSeconds: number;
  readonly baseAccuracy: number;
  readonly rangeProfile: RangeProfile;
  readonly heat: number;
  readonly role: WeaponRole;
  readonly resolutionKind: WeaponResolutionKind;
}

export interface WeaponInstance extends EquipmentInstance {
  readyTick: number;
}
