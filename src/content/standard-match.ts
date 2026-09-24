import type { MatchConfiguration } from "../domain/match.js";
import { hashArenaDefinition } from "../arena/arena-hash.js";
import { normalizeArenaDefinition } from "../arena/normalization.js";
import { canonicalSha256 } from "../core/hashes.js";
import { hashRulesConfiguration } from "../core/rules-configuration-identity.js";
import { secondsToTicks } from "../core/time.js";
import { BUILD_DEFINITIONS } from "./builds.js";
import { CHASSIS_DEFINITIONS } from "./chassis.js";
import { WEAPON_DEFINITIONS } from "./equipment.js";
import { BASE_RULES_SECONDS, createTickRules } from "./rules.js";
import { SOLARIS_V01_ARENA } from "./arenas/solaris-v01.js";
import { createStandardBenchmarkCombatants } from "./standard-benchmark.js";
import { VERSION_IDENTITIES } from "./versions.js";
import { MOVEMENT_CONFIG } from "./movement.js";
import { ACCURACY_RULES, HEAT_RULES } from "./combat-rules.js";
import { BALANCED_AI_CONFIG } from "./balanced-ai.js";

export function createStandardMatchConfiguration(
  seedHex64: string,
): MatchConfiguration {
  const rules = createTickRules(secondsToTicks);
  const arena = normalizeArenaDefinition(SOLARIS_V01_ARENA);
  return {
    seedHex64,
    versions: VERSION_IDENTITIES,
    rules,
    combatants: createStandardBenchmarkCombatants(),
    arena,
    arenaConfigurationHashSha256: hashArenaDefinition(arena),
    contentHashSha256: canonicalSha256({
      chassis: CHASSIS_DEFINITIONS,
      equipment: WEAPON_DEFINITIONS,
      builds: BUILD_DEFINITIONS,
      arena,
    }),
    rulesConfigurationHashSha256: hashRulesConfiguration(
      BASE_RULES_SECONDS,
      rules,
      MOVEMENT_CONFIG,
      ACCURACY_RULES,
      HEAT_RULES,
      BALANCED_AI_CONFIG,
    ),
  };
}
