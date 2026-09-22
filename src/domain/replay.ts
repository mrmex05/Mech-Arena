import type { CombatantConfiguration } from "./combatant.js";
import type { ArenaDefinition } from "./arena.js";
import type { MatchId } from "./ids.js";
import type { VersionIdentities } from "./versions.js";

export interface ReplayDeterministicInputs {
  readonly seedHex64: string;
  readonly tickRate: number;
  readonly combatants: readonly CombatantConfiguration[];
  readonly arena: ArenaDefinition;
  readonly arenaConfigurationHashSha256: string;
  readonly rulesConfigurationHashSha256: string;
  readonly contentHashSha256: string;
}

export interface ReplayExpectedVerification {
  readonly eventStreamSha256: string;
  readonly finalStateSha256: string;
  readonly eventCount: number;
  readonly finalRngDrawCount: number;
}

export interface ReplayDiagnosticMetadata {
  readonly outlierFlags: readonly string[];
  readonly hardTimeout: boolean;
  readonly escalationTriggered: boolean;
  readonly durationTicks: number;
}

export interface ReplayManifest {
  readonly manifestSchemaVersion: "mech-replay-v1";
  readonly matchId: MatchId;
  readonly versions: VersionIdentities;
  readonly deterministicInputs: ReplayDeterministicInputs;
  readonly expectedVerification?: ReplayExpectedVerification;
  readonly diagnostics?: ReplayDiagnosticMetadata;
}
