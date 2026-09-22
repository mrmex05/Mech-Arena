import type { MatchState } from "../domain/match.js";
import type { ReplayManifest } from "../domain/replay.js";
import { hashEventStream } from "../events/event-serialization.js";
import { canonicalJson } from "./canonical-json.js";
import { hashFinalState } from "./snapshots.js";

export function createReplayManifest(
  match: MatchState,
  includeVerification = true,
): ReplayManifest {
  const expectedVerification = includeVerification
    ? {
        eventStreamSha256: hashEventStream(match.events),
        finalStateSha256: hashFinalState(match),
        eventCount: match.events.length,
        finalRngDrawCount: match.rngDrawCount,
      }
    : undefined;

  return {
    manifestSchemaVersion: "mech-replay-v1",
    matchId: match.id,
    versions: structuredClone(match.configuration.versions),
    deterministicInputs: {
      seedHex64: match.configuration.seedHex64,
      tickRate: match.configuration.rules.tickRate,
      combatants: structuredClone(match.configuration.combatants),
      arena: structuredClone(match.configuration.arena),
      arenaConfigurationHashSha256:
        match.configuration.arenaConfigurationHashSha256,
      rulesConfigurationHashSha256:
        match.configuration.rulesConfigurationHashSha256,
      contentHashSha256: match.configuration.contentHashSha256,
    },
    ...(expectedVerification === undefined ? {} : { expectedVerification }),
    ...(match.phase !== "FINISHED"
      ? {}
      : {
          diagnostics: {
            outlierFlags: match.telemetry.hardTimeout ? ["HARD_TIMEOUT"] : [],
            hardTimeout: match.telemetry.hardTimeout,
            escalationTriggered: match.telemetry.escalationTriggered,
            durationTicks: match.tick,
          },
        }),
  };
}

export function normalizeReplayManifest(manifest: ReplayManifest): ReplayManifest {
  return JSON.parse(canonicalJson(manifest)) as ReplayManifest;
}
