import type { CombatantState } from "../domain/combatant.js";
import type {
  MatchStartedPayload,
  SpawnAssignedPayload,
} from "../domain/event.js";
import { asId } from "../domain/ids.js";
import {
  MatchPhase,
  type MatchConfiguration,
  type MatchState,
} from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import { canonicalSha256 } from "./hashes.js";
import { normalizeMatchConfiguration } from "./configuration.js";
import { DeterministicRng } from "./prng.js";

export function deterministicMatchId(configuration: MatchConfiguration): string {
  return `match-${canonicalSha256(configuration).slice(0, 20)}`;
}

export function initializeMatch(input: MatchConfiguration): MatchState {
  const configuration = normalizeMatchConfiguration(input);
  const rng = new DeterministicRng(configuration.seedHex64);
  const shuffledSpawns = [...configuration.arena.spawns];
  rng.shuffleInPlace(shuffledSpawns, "spawn-shuffle");
  const matchId = asId<"MatchId">(deterministicMatchId(configuration));

  const combatants: CombatantState[] = configuration.combatants.map(
    (combatant, index) => {
      const spawn = shuffledSpawns[index];
      if (spawn === undefined) {
        throw new Error(`No spawn available for ${combatant.id}`);
      }
      return {
        id: combatant.id,
        configuration: combatant,
        spawnId: spawn.id,
        position: { ...spawn.position },
        facingRadians: spawn.facingRadians,
        lifecycle: "DEPLOYED",
        armor: combatant.chassis.armor,
        structure: combatant.chassis.structure,
        heat: {
          current: 0,
          capacity: combatant.chassis.heatCapacity,
          coolingPerSecond: combatant.chassis.coolingPerSecond,
          state: "NORMAL",
        },
        equipment: combatant.equipment.map((item) => item.definition.kind === "weapon"
          ? {
              id: item.instanceId,
              definitionId: item.definitionId,
              operational: true,
              readyTick: 0,
            }
          : {
              id: item.instanceId,
              definitionId: item.definitionId,
              operational: true,
            }),
        weaponGroups: combatant.weaponGroups.map((group) => ({
          id: group.id,
          memberInstanceIds: [...group.memberInstanceIds],
        })),
        kos: 0,
        ai: {
          doctrine: "BALANCED",
          nextDecisionTick: 0,
          targetMemories: [],
          incomingThreats: [],
          lastProcessedThreatEventSequence: 0,
          threatOverrideCooldownUntilTick: 0,
        },
      };
    },
  );

  const snapshot = rng.snapshot();
  const match: MatchState = {
    id: matchId,
    configuration,
    tick: 0,
    phase: MatchPhase.INITIALIZING,
    phaseEnteredTick: 0,
    eventSequence: 0,
    combatants,
    attacks: [],
    projectiles: [],
    damageContributions: [],
    events: [],
    telemetry: {
      matchId,
      seed: configuration.seedHex64,
      startedTick: 0,
      escalationTriggered: false,
      hardTimeout: false,
      combatants: combatants.map((combatant) => ({
        combatantId: combatant.id,
        spawnId: combatant.spawnId!,
        kos: 0,
      })),
    },
    rngState: snapshot.state,
    rngDrawCount: snapshot.drawCount,
  };

  emitEvent<MatchStartedPayload>(match, "MATCH_STARTED", {
    seed: configuration.seedHex64,
    combatantIds: combatants.map(({ id }) => id),
  });
  for (const combatant of combatants) {
    emitEvent<SpawnAssignedPayload>(match, "SPAWN_ASSIGNED", {
      combatantId: combatant.id,
      spawnId: combatant.spawnId!,
      position: { ...combatant.position! },
      facingRadians: combatant.facingRadians!,
    });
  }
  return match;
}
