import type { ChassisDefinitionId } from "./ids.js";

export type ChassisClass = "LIGHT" | "MEDIUM" | "HEAVY" | "ASSAULT";

export interface ChassisDefinition {
  readonly id: ChassisDefinitionId;
  readonly name: string;
  readonly chassisClass: ChassisClass;
  readonly armor: number;
  readonly structure: number;
  readonly relativeSpeed: number;
  readonly relativeTurnRate: number;
  readonly heatCapacity: number;
  readonly coolingPerSecond: number;
  readonly equipmentCapacity: number;
  readonly collisionRadius: number;
}
