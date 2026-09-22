import type { MatchConfiguration } from "../domain/match.js";
import { canonicalSha256 } from "../core/hashes.js";
import { secondsToTicks } from "../core/time.js";
import { BUILD_DEFINITIONS } from "./builds.js";
import { CHASSIS_DEFINITIONS } from "./chassis.js";
import { WEAPON_DEFINITIONS } from "./equipment.js";
import { BASE_RULES_SECONDS, createTickRules } from "./rules.js";
import {
  createStandardBenchmarkCombatants,
  STANDARD_SPAWN_IDS,
} from "./standard-benchmark.js";
import { VERSION_IDENTITIES } from "./versions.js";

export function createStandardMatchConfiguration(
  seedHex64: string,
): MatchConfiguration {
  const rules = createTickRules(secondsToTicks);
  return {
    seedHex64,
    versions: VERSION_IDENTITIES,
    rules,
    combatants: createStandardBenchmarkCombatants(),
    spawnIds: STANDARD_SPAWN_IDS,
    contentHashSha256: canonicalSha256({
      chassis: CHASSIS_DEFINITIONS,
      equipment: WEAPON_DEFINITIONS,
      builds: BUILD_DEFINITIONS,
    }),
    rulesConfigurationHashSha256: canonicalSha256({
      seconds: BASE_RULES_SECONDS,
      ticks: rules,
    }),
  };
}
