import type {
  BuildDefinition,
  CombatantConfiguration,
} from "../domain/combatant.js";
import type { EquipmentDefinitionBase } from "../domain/equipment.js";
import type { ChassisDefinition } from "../domain/chassis.js";
import type { WeaponDefinition } from "../domain/weapon.js";
import { validateRangeProfile } from "../combat/range.js";

export class ConfigurationValidationError extends Error {
  public constructor(public readonly problems: readonly string[]) {
    super(`Invalid configuration:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    this.name = "ConfigurationValidationError";
  }
}

function duplicateValues(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      duplicates.add(value);
    }
    seen.add(value);
  }
  return [...duplicates].sort();
}

export function validateDefinitions(
  chassisDefinitions: readonly ChassisDefinition[],
  equipmentDefinitions: readonly EquipmentDefinitionBase[],
  buildDefinitions: readonly BuildDefinition[],
): void {
  const problems: string[] = [];
  for (const duplicate of duplicateValues(chassisDefinitions.map(({ id }) => id))) {
    problems.push(`Duplicate chassis definition ID: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(equipmentDefinitions.map(({ id }) => id))) {
    problems.push(`Duplicate equipment definition ID: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(buildDefinitions.map(({ id }) => id))) {
    problems.push(`Duplicate build definition ID: ${duplicate}`);
  }

  const chassisById = new Map(chassisDefinitions.map((item) => [item.id, item]));
  const equipmentById = new Map(equipmentDefinitions.map((item) => [item.id, item]));

  for (const chassis of chassisDefinitions) {
    if (!Number.isFinite(chassis.heatCapacity) || chassis.heatCapacity <= 0) {
      problems.push(`${chassis.id} heat capacity must be finite and positive`);
    }
    if (!Number.isFinite(chassis.coolingPerSecond) || chassis.coolingPerSecond < 0) {
      problems.push(`${chassis.id} cooling must be finite and non-negative`);
    }
  }
  for (const equipment of equipmentDefinitions) {
    if (equipment.kind === "weapon") {
      const weapon = equipment as WeaponDefinition;
      try {
        validateRangeProfile(weapon.rangeProfile);
      } catch (error) {
        problems.push(`${weapon.id} has invalid range profile: ${(error as Error).message}`);
      }
      if (!Number.isFinite(weapon.cooldownSeconds) || weapon.cooldownSeconds < 0) {
        problems.push(`${weapon.id} cooldown must be finite and non-negative`);
      }
      if (!Number.isFinite(weapon.heat) || weapon.heat < 0) {
        problems.push(`${weapon.id} heat must be finite and non-negative`);
      }
      if (!Number.isFinite(weapon.damage) || weapon.damage < 0) {
        problems.push(`${weapon.id} damage must be finite and non-negative`);
      }
      if (weapon.attackMode === "PROJECTILE" && (!Number.isFinite(weapon.projectileSpeed) || weapon.projectileSpeed! <= 0)) {
        problems.push(`${weapon.id} projectile speed must be finite and positive`);
      }
      if (weapon.attackMode === "INSTANT" && weapon.projectileSpeed !== undefined) {
        problems.push(`${weapon.id} instant attack must not define projectile speed`);
      }
      if (weapon.resolutionKind === "partial-volley" && (!Number.isInteger(weapon.missileCount) || weapon.missileCount! <= 0)) {
        problems.push(`${weapon.id} missile count must be a positive integer`);
      }
      if (weapon.resolutionKind === "single" && weapon.missileCount !== undefined) {
        problems.push(`${weapon.id} single attack must not define missile count`);
      }
    }
  }

  for (const build of buildDefinitions) {
    const chassis = chassisById.get(build.chassisDefinitionId);
    if (chassis === undefined) {
      problems.push(`${build.id} references unknown chassis ${build.chassisDefinitionId}`);
      continue;
    }

    for (const duplicate of duplicateValues(build.equipment.map(({ slotId }) => slotId))) {
      problems.push(`${build.id} has duplicate equipment slot ${duplicate}`);
    }
    for (const duplicate of duplicateValues(build.weaponGroups.map(({ id }) => id))) {
      problems.push(`${build.id} has duplicate weapon group ${duplicate}`);
    }

    let usedCapacity = 0;
    const slots = new Map(build.equipment.map((slot) => [slot.slotId, slot]));
    for (const slot of build.equipment) {
      const definition = equipmentById.get(slot.equipmentDefinitionId);
      if (definition === undefined) {
        problems.push(
          `${build.id} slot ${slot.slotId} references unknown equipment ${slot.equipmentDefinitionId}`,
        );
      } else {
        usedCapacity += definition.equipmentCapacity;
      }
    }
    if (usedCapacity > chassis.equipmentCapacity) {
      problems.push(
        `${build.id} uses ${usedCapacity} equipment capacity but ${chassis.id} permits ${chassis.equipmentCapacity}`,
      );
    }

    const groupedSlots = new Set<string>();
    for (const group of build.weaponGroups) {
      if (group.memberSlotIds.length === 0) {
        problems.push(`${build.id} group ${group.id} is empty`);
      }
      for (const slotId of group.memberSlotIds) {
        const slot = slots.get(slotId);
        if (slot === undefined) {
          problems.push(`${build.id} group ${group.id} references missing slot ${slotId}`);
          continue;
        }
        if (groupedSlots.has(slotId)) {
          problems.push(`${build.id} slot ${slotId} belongs to multiple groups`);
        }
        groupedSlots.add(slotId);
        const definition = equipmentById.get(slot.equipmentDefinitionId);
        if (definition !== undefined && definition.kind !== "weapon") {
          problems.push(`${build.id} group ${group.id} contains non-weapon slot ${slotId}`);
        }
      }
    }
  }

  if (problems.length > 0) {
    throw new ConfigurationValidationError(problems);
  }
}

export function validateStandardCombatants(
  combatants: readonly CombatantConfiguration[],
  expectedCount = 8,
  allowExperimentalCapacityOverflow = false,
): void {
  const problems: string[] = [];
  if (combatants.length !== expectedCount) {
    problems.push(`Configuration requires exactly ${expectedCount} combatants, received ${combatants.length}`);
  }
  for (const duplicate of duplicateValues(combatants.map(({ id }) => id))) {
    problems.push(`Duplicate combatant ID: ${duplicate}`);
  }
  for (const combatant of combatants) {
    if (combatant.chassis.id !== combatant.chassisDefinitionId) {
      problems.push(`${combatant.id} chassis snapshot ID does not match its chassisDefinitionId`);
    }
    const usedCapacity = combatant.equipment.reduce(
      (total, item) => total + item.definition.equipmentCapacity,
      0,
    );
    if (!allowExperimentalCapacityOverflow && usedCapacity > combatant.chassis.equipmentCapacity) {
      problems.push(`${combatant.id} exceeds chassis equipment capacity`);
    }
    for (const duplicate of duplicateValues(
      combatant.equipment.map(({ instanceId }) => instanceId),
    )) {
      problems.push(`${combatant.id} has duplicate equipment instance ${duplicate}`);
    }
    const equipmentIds = new Set(
      combatant.equipment.map(({ instanceId }) => instanceId),
    );
    for (const item of combatant.equipment) {
      if (item.definition.id !== item.definitionId) {
        problems.push(`${item.instanceId} definition snapshot ID does not match definitionId`);
      }
    }
    const grouped = new Set<string>();
    for (const group of combatant.weaponGroups) {
      for (const memberId of group.memberInstanceIds) {
        if (!equipmentIds.has(memberId)) {
          problems.push(`${group.id} references missing equipment instance ${memberId}`);
        }
        const member = combatant.equipment.find((item) => item.instanceId === memberId);
        if (member !== undefined && member.definition.kind !== "weapon") {
          problems.push(`${group.id} contains non-weapon equipment ${memberId}`);
        }
        if (grouped.has(memberId)) {
          problems.push(`${memberId} belongs to multiple weapon groups`);
        }
        grouped.add(memberId);
      }
    }
  }
  if (problems.length > 0) {
    throw new ConfigurationValidationError(problems);
  }
}
