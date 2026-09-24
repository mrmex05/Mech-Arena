import type { CombatantConfiguration } from "../domain/combatant.js";
import type { MatchConfiguration } from "../domain/match.js";
import { hashArenaDefinition } from "../arena/arena-hash.js";
import { validateArenaDefinition } from "../arena/validation.js";
import { normalizeArenaDefinition } from "../arena/normalization.js";
import { normalizeSeedHex64 } from "./prng.js";
import { stableSortById, stableSortStrings } from "./ordering.js";
import { validateStandardCombatants } from "./validation.js";

function normalizeCombatant(
  combatant: CombatantConfiguration,
): CombatantConfiguration {
  return {
    ...structuredClone(combatant),
    equipment: stableSortById(
      combatant.equipment.map((item) => ({ ...item, id: item.instanceId })),
    ).map(({ id: _id, ...item }) => item),
    weaponGroups: stableSortById(combatant.weaponGroups).map((group) => ({
      ...structuredClone(group),
      memberInstanceIds: stableSortStrings(group.memberInstanceIds),
    })),
  };
}

export function normalizeMatchConfiguration(
  configuration: MatchConfiguration,
  expectedCombatantCount = 8,
  expectedSpawnCount = expectedCombatantCount,
  allowExperimentalCapacityOverflow = false,
): MatchConfiguration {
  validateStandardCombatants(
    configuration.combatants,
    expectedCombatantCount,
    allowExperimentalCapacityOverflow,
  );
  const arena = normalizeArenaDefinition(configuration.arena);
  const largestCollisionRadius = Math.max(
    ...configuration.combatants.map(({ chassis }) => chassis.collisionRadius),
  );
  validateArenaDefinition(arena, largestCollisionRadius, expectedSpawnCount);
  if (configuration.versions.arenaId !== arena.id) {
    throw new Error("Version arena ID does not match arena content");
  }
  if (configuration.versions.arenaVersion !== arena.version) {
    throw new Error("Version arena version does not match arena content");
  }
  const arenaConfigurationHashSha256 = hashArenaDefinition(arena);
  if (arenaConfigurationHashSha256 !== configuration.arenaConfigurationHashSha256) {
    throw new Error("Arena configuration hash does not match arena content");
  }
  if (configuration.versions.compatibleNodeMajor !== 24) {
    throw new Error("Stage 3 requires compatible Node major 24");
  }
  return {
    seedHex64: normalizeSeedHex64(configuration.seedHex64),
    versions: structuredClone(configuration.versions),
    rules: structuredClone(configuration.rules),
    combatants: stableSortById(configuration.combatants).map(normalizeCombatant),
    arena,
    arenaConfigurationHashSha256,
    contentHashSha256: configuration.contentHashSha256,
    rulesConfigurationHashSha256: configuration.rulesConfigurationHashSha256,
  };
}
