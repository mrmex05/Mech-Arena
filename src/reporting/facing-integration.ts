import { normalizeAngleRadians } from "../arena/geometry.js";
import { BUILD_DEFINITIONS } from "../content/builds.js";
import { instantiateBuild } from "../content/standard-benchmark.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { initializeMatch } from "../core/initialize-match.js";
import { hashFinalState } from "../core/snapshots.js";
import { stepMatch } from "../core/step-match.js";
import type { BalancedTacticalMode } from "../domain/ai-state.js";
import type { MatchConfiguration, MatchState } from "../domain/match.js";
import { MatchPhase } from "../domain/match.js";
import { asId } from "../domain/ids.js";
import { hashEventStream } from "../events/event-serialization.js";
import { canonicalSha256 } from "../core/hashes.js";

export const FACING_INTEGRATION_REPORT_SCHEMA = "combat-baseline-v01-facing-integration-v1";

export interface FacingObservedResult {
  readonly seed: string;
  readonly builds: readonly string[];
  readonly finishReason: string;
  readonly durationTicks: number;
  readonly rngDrawCount: number;
  readonly eventHash: string;
  readonly finalStateHash: string;
  readonly modeTicks: Readonly<Record<BalancedTacticalMode, number>>;
  readonly modeTransitions: number;
  readonly angularAttempts: number;
  readonly recoveries: number;
  readonly presentationTicks: Readonly<Record<"FRONT" | "SIDE" | "REAR", number>>;
  readonly availableTranslation: number;
  readonly actualTranslation: number;
  readonly translationForfeited: number;
  readonly availableTurn: number;
  readonly actualTurn: number;
  readonly attacksWhileManeuvering: number;
  readonly hitsWhileManeuvering: number;
  readonly directionalArmorDamage: Readonly<Record<"FRONT" | "LEFT" | "RIGHT" | "REAR", number>>;
  readonly pathFailures: number;
}

const MODES: readonly BalancedTacticalMode[] = ["FRONTAL_ENGAGEMENT", "ANGULAR_POSITIONING", "FACING_PRESERVATION", "RECOVER_REASSESS"];

export function experimentalMatchConfiguration(seed: string, buildIds: readonly string[]): MatchConfiguration {
  const base = createStandardMatchConfiguration(seed);
  const requested = buildIds.map((buildId, index) => {
    const build = BUILD_DEFINITIONS.find((item) => item.id === buildId);
    if (build === undefined) throw new Error(`Unknown build ${buildId}`);
    return instantiateBuild(asId<"CombatantId">(`certification-${String(index + 1).padStart(2, "0")}`), build);
  });
  return { ...base, combatants: [...requested, ...base.combatants.slice(buildIds.length)] };
}

export function observeFacingMatch(configuration: MatchConfiguration, participantCount = configuration.combatants.length): FacingObservedResult {
  const match = initializeMatch(configuration);
  // The production configuration contract requires eight combatants. Sparse
  // certification is therefore an explicitly non-production fixture: allow
  // deployment to initialize normally, then remove non-participants before
  // the first active gameplay tick. Removing them before deployment is wrong
  // because activateAllCombatants would authoritatively reactivate them.
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match, { fireControlMode: "BALANCED_AUTONOMOUS" });
  for (const combatant of match.combatants.slice(participantCount)) combatant.lifecycle = "DESTROYED";
  const modeTicks = Object.fromEntries(MODES.map((mode) => [mode, 0])) as Record<BalancedTacticalMode, number>;
  const presentations = { FRONT: 0, SIDE: 0, REAR: 0 };
  const damage = { FRONT: 0, LEFT: 0, RIGHT: 0, REAR: 0 };
  const priorModes = new Map<string, BalancedTacticalMode>();
  let transitions = 0, angularAttempts = 0, recoveries = 0, availableTranslation = 0, actualTranslation = 0, availableTurn = 0, actualTurn = 0, attacks = 0, hits = 0, cursor = 0;
  while ((match.phase as MatchPhase) !== MatchPhase.FINISHED) {
    stepMatch(match, { fireControlMode: "BALANCED_AUTONOMOUS" });
    for (const combatant of match.combatants) {
      if (combatant.lifecycle !== "ACTIVE" || combatant.position === undefined || combatant.facingRadians === undefined) continue;
      const mode = combatant.ai.tactical.mode; modeTicks[mode]++;
      const prior = priorModes.get(combatant.id);
      if (prior !== undefined && prior !== mode) { transitions++; if (mode === "ANGULAR_POSITIONING") angularAttempts++; if (mode === "RECOVER_REASSESS") recoveries++; }
      priorModes.set(combatant.id, mode);
      const memory = combatant.ai.targetMemories.find((item) => item.targetId === combatant.ai.currentTargetId);
      if (memory !== undefined) {
        const bearing = Math.atan2(memory.lastKnownPosition.y - combatant.position.y, memory.lastKnownPosition.x - combatant.position.x);
        const error = Math.abs(normalizeAngleRadians(bearing - combatant.facingRadians));
        error <= Math.PI / 4 ? presentations.FRONT++ : error >= 3 * Math.PI / 4 ? presentations.REAR++ : presentations.SIDE++;
      }
    }
    for (; cursor < match.events.length; cursor++) {
      const event = match.events[cursor]!; const payload = event.payload as Record<string, any>;
      const attacker = match.combatants.find((item) => item.id === payload.attackerId);
      if (event.type === "WEAPON_GROUP_FIRED" && attacker?.ai.tactical.mode !== "FRONTAL_ENGAGEMENT") attacks++;
      if (event.type === "ATTACK_HIT" && attacker?.ai.tactical.mode !== "FRONTAL_ENGAGEMENT") hits++;
      if (event.type === "ARMOR_DAMAGED" && payload.facing !== undefined) damage[payload.facing as keyof typeof damage] += payload.amountApplied;
    }
  }
  for (const combatant of match.combatants) { const authority = combatant.ai.movementAuthority; availableTranslation += authority.translationOpportunity; actualTranslation += authority.translationUsed; availableTurn += authority.rotationOpportunity; actualTurn += authority.rotationUsed; }
  return Object.freeze({ seed: configuration.seedHex64, builds: configuration.combatants.slice(0, participantCount).map((item) => item.buildDefinitionId), finishReason: match.telemetry.finishReason!, durationTicks: (match.finishedTick ?? match.tick) - (match.activeStartTick ?? 0), rngDrawCount: match.rngDrawCount, eventHash: hashEventStream(match.events), finalStateHash: hashFinalState(match), modeTicks, modeTransitions: transitions, angularAttempts, recoveries, presentationTicks: presentations, availableTranslation, actualTranslation, translationForfeited: availableTranslation - actualTranslation, availableTurn, actualTurn, attacksWhileManeuvering: attacks, hitsWhileManeuvering: hits, directionalArmorDamage: damage, pathFailures: match.telemetry.combatants.reduce((sum, item) => sum + item.pathFailures, 0) });
}

export function facingResultsHash(results: readonly FacingObservedResult[]): string {
  return canonicalSha256({ schema: FACING_INTEGRATION_REPORT_SCHEMA, results });
}
