import type { BuildDefinition } from "../domain/combatant.js";
import { asId } from "../domain/ids.js";

const chassis = {
  light: asId<"ChassisDefinitionId">("light"),
  medium: asId<"ChassisDefinitionId">("medium"),
  heavy: asId<"ChassisDefinitionId">("heavy"),
  assault: asId<"ChassisDefinitionId">("assault"),
};

const weapon = {
  mediumLaser: asId<"EquipmentDefinitionId">("medium-laser"),
  autocannon: asId<"EquipmentDefinitionId">("autocannon"),
  srm: asId<"EquipmentDefinitionId">("srm-launcher"),
  lrm: asId<"EquipmentDefinitionId">("lrm-launcher"),
  heavyEnergy: asId<"EquipmentDefinitionId">("heavy-energy"),
};

export const BUILD_DEFINITIONS: readonly BuildDefinition[] = Object.freeze([
  {
    id: asId<"BuildDefinitionId">("light-skirmisher"),
    name: "Light Skirmisher",
    chassisDefinitionId: chassis.light,
    equipment: [1, 2, 3, 4].map((number) => ({
      slotId: `laser-${number}`,
      equipmentDefinitionId: weapon.mediumLaser,
    })),
    weaponGroups: [
      {
        id: "lasers",
        name: "Lasers",
        memberSlotIds: ["laser-1", "laser-2", "laser-3", "laser-4"],
      },
    ],
  },
  {
    id: asId<"BuildDefinitionId">("medium-generalist"),
    name: "Medium Generalist",
    chassisDefinitionId: chassis.medium,
    equipment: [
      { slotId: "autocannon-1", equipmentDefinitionId: weapon.autocannon },
      { slotId: "autocannon-2", equipmentDefinitionId: weapon.autocannon },
      { slotId: "laser-1", equipmentDefinitionId: weapon.mediumLaser },
      { slotId: "laser-2", equipmentDefinitionId: weapon.mediumLaser },
    ],
    weaponGroups: [
      {
        id: "autocannons",
        name: "Autocannons",
        memberSlotIds: ["autocannon-1", "autocannon-2"],
      },
      {
        id: "lasers",
        name: "Lasers",
        memberSlotIds: ["laser-1", "laser-2"],
      },
    ],
  },
  {
    id: asId<"BuildDefinitionId">("heavy-fire-support"),
    name: "Heavy Fire Support",
    chassisDefinitionId: chassis.heavy,
    equipment: [
      { slotId: "lrm-1", equipmentDefinitionId: weapon.lrm },
      { slotId: "lrm-2", equipmentDefinitionId: weapon.lrm },
      { slotId: "heavy-energy-1", equipmentDefinitionId: weapon.heavyEnergy },
      { slotId: "laser-1", equipmentDefinitionId: weapon.mediumLaser },
    ],
    weaponGroups: [
      { id: "lrms", name: "LRMs", memberSlotIds: ["lrm-1", "lrm-2"] },
      {
        id: "heavy-energy",
        name: "Heavy Energy",
        memberSlotIds: ["heavy-energy-1"],
      },
      { id: "laser", name: "Laser", memberSlotIds: ["laser-1"] },
    ],
  },
  {
    id: asId<"BuildDefinitionId">("assault-brawler"),
    name: "Assault Brawler",
    chassisDefinitionId: chassis.assault,
    equipment: [
      { slotId: "srm-1", equipmentDefinitionId: weapon.srm },
      { slotId: "srm-2", equipmentDefinitionId: weapon.srm },
      { slotId: "autocannon-1", equipmentDefinitionId: weapon.autocannon },
      { slotId: "autocannon-2", equipmentDefinitionId: weapon.autocannon },
      { slotId: "laser-1", equipmentDefinitionId: weapon.mediumLaser },
      { slotId: "laser-2", equipmentDefinitionId: weapon.mediumLaser },
    ],
    weaponGroups: [
      { id: "srms", name: "SRMs", memberSlotIds: ["srm-1", "srm-2"] },
      {
        id: "autocannons",
        name: "Autocannons",
        memberSlotIds: ["autocannon-1", "autocannon-2"],
      },
      {
        id: "lasers",
        name: "Lasers",
        memberSlotIds: ["laser-1", "laser-2"],
      },
    ],
  },
]);
