import type {
  BuildDefinition,
  CombatantConfiguration,
} from "../domain/combatant.js";
import {
  asId,
  type CombatantId,
  type EquipmentInstanceId,
} from "../domain/ids.js";
import { BUILD_DEFINITIONS } from "./builds.js";
import { CHASSIS_DEFINITIONS } from "./chassis.js";
import { WEAPON_DEFINITIONS } from "./equipment.js";

export const STANDARD_SPAWN_IDS = Object.freeze(
  Array.from({ length: 8 }, (_, index) =>
    asId<"SpawnId">(`spawn-${String(index + 1).padStart(2, "0")}`),
  ),
);

const standardBuildOrder = [
  "light-skirmisher",
  "light-skirmisher",
  "medium-generalist",
  "medium-generalist",
  "heavy-fire-support",
  "heavy-fire-support",
  "assault-brawler",
  "assault-brawler",
] as const;

function requireBuild(id: string): BuildDefinition {
  const build = BUILD_DEFINITIONS.find((candidate) => candidate.id === id);
  if (build === undefined) {
    throw new Error(`Missing benchmark build: ${id}`);
  }
  return build;
}

function requireChassis(id: string) {
  const definition = CHASSIS_DEFINITIONS.find((candidate) => candidate.id === id);
  if (definition === undefined) {
    throw new Error(`Missing chassis definition: ${id}`);
  }
  return definition;
}

function requireEquipment(id: string) {
  const definition = WEAPON_DEFINITIONS.find((candidate) => candidate.id === id);
  if (definition === undefined) {
    throw new Error(`Missing equipment definition: ${id}`);
  }
  return definition;
}

export function instantiateBuild(
  combatantId: CombatantId,
  build: BuildDefinition,
): CombatantConfiguration {
  const instancesBySlot = new Map<string, EquipmentInstanceId>();
  const equipment = build.equipment.map((slot, index) => {
    const instanceId = asId<"EquipmentInstanceId">(
      `${combatantId}:equipment:${String(index + 1).padStart(2, "0")}`,
    );
    instancesBySlot.set(slot.slotId, instanceId);
    return {
      instanceId,
      definitionId: slot.equipmentDefinitionId,
      definition: requireEquipment(slot.equipmentDefinitionId),
      slotId: slot.slotId,
    };
  });

  const weaponGroups = build.weaponGroups.map((group) => ({
    id: asId<"WeaponGroupId">(`${combatantId}:group:${group.id}`),
    name: group.name,
    memberInstanceIds: group.memberSlotIds.map((slotId) => {
      const instanceId = instancesBySlot.get(slotId);
      if (instanceId === undefined) {
        throw new Error(`Group ${group.id} references missing slot ${slotId}`);
      }
      return instanceId;
    }),
  }));

  return {
    id: combatantId,
    buildDefinitionId: build.id,
    chassisDefinitionId: build.chassisDefinitionId,
    chassis: requireChassis(build.chassisDefinitionId),
    doctrine: "BALANCED",
    equipment,
    weaponGroups,
  };
}

export function createStandardBenchmarkCombatants(): readonly CombatantConfiguration[] {
  return standardBuildOrder.map((buildId, index) => {
    const combatantId = asId<"CombatantId">(
      `combatant-${String(index + 1).padStart(2, "0")}`,
    );
    return instantiateBuild(combatantId, requireBuild(buildId));
  });
}
