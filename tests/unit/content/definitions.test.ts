import assert from "node:assert/strict";
import test from "node:test";
import { canonicalSha256 } from "../../../src/core/hashes.js";
import { BUILD_DEFINITIONS } from "../../../src/content/builds.js";
import { CHASSIS_DEFINITIONS } from "../../../src/content/chassis.js";
import { WEAPON_DEFINITIONS } from "../../../src/content/equipment.js";
import { createStandardBenchmarkCombatants } from "../../../src/content/standard-benchmark.js";
import type { BuildDefinition } from "../../../src/domain/combatant.js";
import type { EquipmentDefinitionBase } from "../../../src/domain/equipment.js";
import { asId } from "../../../src/domain/ids.js";
import {
  validateDefinitions,
  validateStandardCombatants,
} from "../../../src/core/validation.js";

test("approved chassis, weapons, builds, and groups validate", () => {
  assert.doesNotThrow(() =>
    validateDefinitions(CHASSIS_DEFINITIONS, WEAPON_DEFINITIONS, BUILD_DEFINITIONS),
  );
  assert.equal(CHASSIS_DEFINITIONS.length, 4);
  assert.equal(WEAPON_DEFINITIONS.length, 5);
  assert.equal(BUILD_DEFINITIONS.length, 4);
});

test("standard benchmark is normalized as two copies of each build", () => {
  const combatants = createStandardBenchmarkCombatants();
  validateStandardCombatants(combatants);
  assert.equal(combatants.length, 8);
  const counts = new Map<string, number>();
  for (const combatant of combatants) {
    counts.set(
      combatant.buildDefinitionId,
      (counts.get(combatant.buildDefinitionId) ?? 0) + 1,
    );
    assert.equal(combatant.doctrine, "BALANCED");
  }
  assert.deepEqual(Object.fromEntries(counts), {
    "light-skirmisher": 2,
    "medium-generalist": 2,
    "heavy-fire-support": 2,
    "assault-brawler": 2,
  });
});

test("equipment capacity violations are rejected", () => {
  const source = BUILD_DEFINITIONS[0]!;
  const invalid: BuildDefinition = {
    ...source,
    id: asId<"BuildDefinitionId">("over-capacity"),
    equipment: [
      ...source.equipment,
      {
        slotId: "laser-5",
        equipmentDefinitionId: asId<"EquipmentDefinitionId">("medium-laser"),
      },
    ],
  };
  assert.throws(() =>
    validateDefinitions(CHASSIS_DEFINITIONS, WEAPON_DEFINITIONS, [invalid]),
  );
});

test("missing group members and duplicate IDs are rejected", () => {
  const source = BUILD_DEFINITIONS[0]!;
  const invalid: BuildDefinition = {
    ...source,
    weaponGroups: [
      { id: "bad", name: "Bad", memberSlotIds: ["does-not-exist"] },
    ],
  };
  assert.throws(() =>
    validateDefinitions(
      [...CHASSIS_DEFINITIONS, CHASSIS_DEFINITIONS[0]!],
      WEAPON_DEFINITIONS,
      [invalid],
    ),
  );
});

test("the equipment base supports non-weapon equipment without firing fields", () => {
  const utility: EquipmentDefinitionBase = {
    id: asId<"EquipmentDefinitionId">("test-utility"),
    kind: "utility",
    name: "Test Utility",
    equipmentCapacity: 1,
  };
  const build: BuildDefinition = {
    id: asId<"BuildDefinitionId">("test-utility-build"),
    name: "Test Utility Build",
    chassisDefinitionId: CHASSIS_DEFINITIONS[0]!.id,
    equipment: [{ slotId: "utility-1", equipmentDefinitionId: utility.id }],
    weaponGroups: [],
  };
  assert.doesNotThrow(() =>
    validateDefinitions(CHASSIS_DEFINITIONS, [...WEAPON_DEFINITIONS, utility], [build]),
  );
});

test("chassis class does not prohibit an otherwise capacity-valid weapon", () => {
  const build: BuildDefinition = {
    id: asId<"BuildDefinitionId">("light-heavy-energy-test"),
    name: "Light Heavy Energy Test",
    chassisDefinitionId: CHASSIS_DEFINITIONS[0]!.id,
    equipment: [
      {
        slotId: "heavy-energy-1",
        equipmentDefinitionId: asId<"EquipmentDefinitionId">("heavy-energy"),
      },
    ],
    weaponGroups: [
      { id: "heavy-energy", name: "Heavy Energy", memberSlotIds: ["heavy-energy-1"] },
    ],
  };
  assert.doesNotThrow(() =>
    validateDefinitions(CHASSIS_DEFINITIONS, WEAPON_DEFINITIONS, [build]),
  );
});

test("weapon range profiles participate in deterministic content identity", () => {
  const baseline = canonicalSha256(WEAPON_DEFINITIONS);
  const changed = WEAPON_DEFINITIONS.map((weapon, weaponIndex) => weaponIndex === 0
    ? { ...weapon, rangeProfile: { ...weapon.rangeProfile, points: weapon.rangeProfile.points.map((point, pointIndex) => pointIndex === 0 ? { ...point, effectiveness: point.effectiveness + 0.01 } : point) } }
    : weapon);
  assert.notEqual(canonicalSha256(changed), baseline);
});

test("Stage 5B weapon launch fields participate in deterministic content identity", () => {
  const baseline = canonicalSha256(WEAPON_DEFINITIONS);
  const variants = [
    WEAPON_DEFINITIONS.map((weapon, index) => index === 0 ? { ...weapon, cooldownSeconds: weapon.cooldownSeconds + 0.1 } : weapon),
    WEAPON_DEFINITIONS.map((weapon, index) => index === 1 ? { ...weapon, projectileSpeed: weapon.projectileSpeed! + 1 } : weapon),
    WEAPON_DEFINITIONS.map((weapon, index) => index === 2 ? { ...weapon, missileCount: weapon.missileCount! + 1 } : weapon),
    WEAPON_DEFINITIONS.map((weapon, index) => index === 0 ? { ...weapon, heat: weapon.heat + 1 } : weapon),
    WEAPON_DEFINITIONS.map((weapon, index) => index === 0 ? { ...weapon, damage: weapon.damage + 1 } : weapon),
    WEAPON_DEFINITIONS.map((weapon, index) => index === 0 ? { ...weapon, attackMode: "PROJECTILE", projectileSpeed: 100 } : weapon),
  ];
  for (const variant of variants) assert.notEqual(canonicalSha256(variant), baseline);
});
