import type { CombatantConfiguration } from "../domain/combatant.js";
import type { MatchConfiguration } from "../domain/match.js";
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
): MatchConfiguration {
  validateStandardCombatants(configuration.combatants);
  if (configuration.spawnIds.length !== 8) {
    throw new Error(`Match requires exactly 8 spawn IDs, received ${configuration.spawnIds.length}`);
  }
  if (new Set(configuration.spawnIds).size !== configuration.spawnIds.length) {
    throw new Error("Spawn IDs must be unique");
  }
  if (configuration.versions.compatibleNodeMajor !== 24) {
    throw new Error("Stage 3 requires compatible Node major 24");
  }
  return {
    seedHex64: normalizeSeedHex64(configuration.seedHex64),
    versions: structuredClone(configuration.versions),
    rules: structuredClone(configuration.rules),
    combatants: stableSortById(configuration.combatants).map(normalizeCombatant),
    spawnIds: stableSortStrings(configuration.spawnIds),
    contentHashSha256: configuration.contentHashSha256,
    rulesConfigurationHashSha256: configuration.rulesConfigurationHashSha256,
  };
}
