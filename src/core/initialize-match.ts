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
import { distributeArmor } from "../combat/directional-armor.js";
import { DIRECTIONAL_ARMOR_RULES } from "../content/combat-rules.js";

export function deterministicMatchId(configuration: MatchConfiguration): string {
  return `match-${canonicalSha256(configuration).slice(0, 20)}`;
}

export function initializeMatch(
  input: MatchConfiguration,
  experimentalExpectedCombatantCount = 8,
  experimentalExpectedSpawnCount = experimentalExpectedCombatantCount,
  allowExperimentalCapacityOverflow = false,
): MatchState {
  const configuration = normalizeMatchConfiguration(
    input,
    experimentalExpectedCombatantCount,
    experimentalExpectedSpawnCount,
    allowExperimentalCapacityOverflow,
  );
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
        armorSections: distributeArmor(combatant.chassis.armor, DIRECTIONAL_ARMOR_RULES.distribution),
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
          tactical: {
            mode: "FRONTAL_ENGAGEMENT",
            modeSinceTick: 0,
            commitmentUntilTick: 0,
            noProgressTicks: 0,
            transitionCount: 0,
            angularAttempts: 0,
            angularFailures: 0,
            reassessments: 0,
          },
          movementAuthority: {
            samples: 0,
            rotationOpportunity: 0,
            rotationUsed: 0,
            translationOpportunity: 0,
            translationBudgetAvailable: 0,
            translationUsed: 0,
            translationForfeitedByFacing: 0,
            zeroTranslationFacingTicks: 0,
          },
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
      schemaVersion: "telemetry-v4",
      matchId,
      seed: configuration.seedHex64,
      startedTick: 0,
      escalationTriggered: false,
      hardTimeout: false,
      eventCursor: 0,
      outliers: [],
      combatants: combatants.map((combatant) => ({
        combatantId: combatant.id,
        buildId: combatant.configuration.buildDefinitionId,
        chassisId: combatant.configuration.chassisDefinitionId,
        spawnId: combatant.spawnId!,
        kos: 0,
        volleys: 0, shots: 0, hits: 0, misses: 0, missileLaunches: 0, missileHits: 0, missileMisses: 0,
        potentialDamage: 0, damageDealt: 0, armorDamageDealt: 0, structureDamageDealt: 0, damageTaken: 0, heatGenerated: 0,
        heatIntegral: 0, heatSamples: 0, maximumHeat: 0, heatStateTicks: { NORMAL: 0, HOT: 0, CRITICAL: 0 },
        heatWithheld: 0, holdReasons: {}, distanceTraveled: 0, speedIntegral: 0, movementSamples: 0,
        stationaryTicks: 0, nearMaximumSpeedTicks: 0, targetDistanceIntegral: 0, targetDistanceSamples: 0,
        belowEnvelopeTicks: 0, withinEnvelopeTicks: 0, aboveEnvelopeTicks: 0,
        targetAcquisitions: 0, targetSelections: 0, targetSwitches: 0, targetLosses: 0, targetLossReasons: {},
        commitmentTicksTotal: 0, commitmentsCompleted: 0, threatOverrides: 0,
        movementIntentChanges: 0, pathRequests: 0, blockedTicks: 0, longestBlockedInterval: 0, replans: 0, pathFailures: 0, recoveryAttempts: 0,
        dogpileTicks: { zero: 0, one: 0, two: 0, threePlus: 0 }, sampleTicks: 0, noTargetTicks: 0, noTargetFinalOpponentTicks: 0, noTargetMultiEnemyTicks: 0, currentBlockedInterval: 0,
        searchEpisodes: 0, finalOpponentSearchEpisodes: 0, multiEnemySearchEpisodes: 0, searchTicks: 0,
        searchObjectivesSelected: 0, searchObjectivesReached: 0, searchPathFailures: 0,
        searchReacquisitions: 0, searchReacquisitionTicksTotal: 0,
        searchReacquisitionDurations: [],
        incomingHitsByFacing: { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 },
        outgoingHitsByFacing: { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 },
        armorDamageByFacing: { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 },
        structureDamageByFacing: { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 },
        depletedArmorHitsByFacing: { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 },
        rearArmorDepletions: 0,
        previousPosition: { ...combatant.position! },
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
