import { distance, normalizeAngleRadians } from "../arena/geometry.js";
import { hasDirectLineOfSight } from "../arena/line-of-sight.js";
import { findPath } from "../arena/pathfinding.js";
import { positionValidForRadius } from "../arena/path-clearance.js";
import { maximumSpeed, turnRate } from "../arena/movement.js";
import { calculateEngagementEnvelope } from "./engagement-envelope.js";
import { BALANCED_AI_CONFIG } from "../content/balanced-ai.js";
import { DIRECTIONAL_ARMOR_RULES } from "../content/combat-rules.js";
import type { BalancedTacticalMode, TargetMemory } from "../domain/ai-state.js";
import type { CombatantState } from "../domain/combatant.js";
import { compareIds } from "../domain/ids.js";
import type { MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { secondsToTicks } from "../core/time.js";

export interface TacticalPolicyInput {
  readonly hasTarget: boolean;
  readonly angularCandidateAvailable: boolean;
  readonly withinEnvelope: boolean;
  readonly angularMobilityRatio: number;
  readonly nonFrontArmorDeficitFraction: number;
  readonly heatCritical: boolean;
}

export function evaluateBalancedTacticalMode(input: TacticalPolicyInput): BalancedTacticalMode {
  if (!input.hasTarget) return "RECOVER_REASSESS";
  if (input.heatCritical || input.nonFrontArmorDeficitFraction >= BALANCED_AI_CONFIG.facingPreservationArmorDeficitFraction) return "FACING_PRESERVATION";
  if (input.angularCandidateAvailable && input.withinEnvelope && input.angularMobilityRatio >= 0.1) return "ANGULAR_POSITIONING";
  return "FRONTAL_ENGAGEMENT";
}

function pathLength(start: Vector2, path: readonly Vector2[]): number {
  let total = 0, cursor = start;
  for (const point of path) { total += distance(cursor, point); cursor = point; }
  return total;
}

export interface AngularCandidate {
  readonly position: Vector2;
  readonly offsetRadians: number;
  readonly pathCost: number;
  readonly score: number;
}

/** Stable, finite candidate set. This requests one reachable position; it is not an orbit controller. */
export function angularCandidates(match: MatchState, combatant: CombatantState, memory: TargetMemory): readonly AngularCandidate[] {
  const envelope = calculateEngagementEnvelope(combatant), radius = envelope.bestDistance;
  const diagonal = Math.hypot(match.configuration.arena.width, match.configuration.arena.height);
  return BALANCED_AI_CONFIG.angularCandidateOffsetsRadians.flatMap((offsetRadians) => {
    const angle = memory.lastKnownFacingRadians + offsetRadians;
    const position = { x: memory.lastKnownPosition.x + Math.cos(angle) * radius, y: memory.lastKnownPosition.y + Math.sin(angle) * radius };
    if (!positionValidForRadius(match.configuration.arena, position, combatant.configuration.chassis.collisionRadius)) return [];
    const path = findPath(match.configuration.arena, combatant.position!, position, combatant.configuration.chassis.collisionRadius);
    if (path === undefined) return [];
    const cost = pathLength(combatant.position!, path), pathEfficiency = Math.max(0, 1 - cost / diagonal);
    const los = hasDirectLineOfSight(match.configuration.arena, position, memory.lastKnownPosition) ? 1 : 0;
    const advantage = Math.abs(offsetRadians) <= Math.PI / 2 + 1e-12 ? 1 : .8;
    return [{ position, offsetRadians, pathCost: cost, score: advantage * BALANCED_AI_CONFIG.angularAdvantageWeight + los * BALANCED_AI_CONFIG.angularLosWeight + pathEfficiency * BALANCED_AI_CONFIG.angularPathEfficiencyWeight }];
  }).sort((a, b) => b.score - a.score || a.pathCost - b.pathCost || a.offsetRadians - b.offsetRadians);
}

function armorDeficit(combatant: CombatantState): number {
  const total = combatant.configuration.chassis.armor, d = DIRECTIONAL_ARMOR_RULES.distribution;
  const front = total * d.FRONT > 0 ? combatant.armorSections.FRONT / (total * d.FRONT) : 0;
  const nonFront = [
    total * d.LEFT > 0 ? combatant.armorSections.LEFT / (total * d.LEFT) : 0,
    total * d.RIGHT > 0 ? combatant.armorSections.RIGHT / (total * d.RIGHT) : 0,
    total * d.REAR > 0 ? combatant.armorSections.REAR / (total * d.REAR) : 0,
  ];
  return Math.max(0, front - Math.min(...nonFront));
}

function transition(combatant: CombatantState, mode: BalancedTacticalMode, tick: number, tickRate: number): void {
  const state = combatant.ai.tactical;
  if (state.mode !== mode) { state.mode = mode; state.modeSinceTick = tick; state.transitionCount += 1; }
  state.commitmentUntilTick = tick + secondsToTicks(BALANCED_AI_CONFIG.tacticalCommitmentSeconds, tickRate);
}

function clearIntent(combatant: CombatantState): void {
  delete combatant.ai.facingIntentRadians;
  delete combatant.ai.tactical.angularObjective;
}

function clearTargetSnapshot(combatant: CombatantState): void {
  clearIntent(combatant);
  delete combatant.ai.tactical.targetId;
  delete combatant.ai.tactical.targetSnapshotPosition;
  delete combatant.ai.tactical.targetSnapshotFacingRadians;
}

function geometryStale(state: CombatantState["ai"]["tactical"], memory: TargetMemory): boolean {
  return state.targetSnapshotPosition !== undefined && (
    distance(state.targetSnapshotPosition, memory.lastKnownPosition) >= BALANCED_AI_CONFIG.tacticalTargetDisplacementWorldUnits ||
    state.targetSnapshotFacingRadians !== undefined && Math.abs(normalizeAngleRadians(memory.lastKnownFacingRadians - state.targetSnapshotFacingRadians)) >= BALANCED_AI_CONFIG.tacticalTargetFacingChangeRadians
  );
}

export function stepBalancedTactics(match: MatchState, tacticalIds: ReadonlySet<string>): void {
  for (const combatant of [...match.combatants].sort((a, b) => compareIds(a.id, b.id))) {
    if (combatant.lifecycle !== "ACTIVE" || combatant.position === undefined) continue;
    const state = combatant.ai.tactical;
    const memory = combatant.ai.targetMemories.find(x => x.targetId === combatant.ai.currentTargetId);
    if (memory === undefined) { transition(combatant, "RECOVER_REASSESS", match.tick, match.configuration.rules.tickRate); clearTargetSnapshot(combatant); continue; }
    if (!tacticalIds.has(combatant.id)) continue;

    const stale = geometryStale(state, memory) || match.tick - state.modeSinceTick >= secondsToTicks(BALANCED_AI_CONFIG.tacticalStaleSeconds, match.configuration.rules.tickRate);
    if (stale) { state.angularFailures = 0; state.noProgressTicks = 0; state.reassessments += 1; }
    if (state.mode === "ANGULAR_POSITIONING" && state.lastProgressPosition !== undefined) {
      if (distance(state.lastProgressPosition, combatant.position) <= 1e-6) state.noProgressTicks += match.configuration.rules.aiDecisionIntervalTicks;
      else state.noProgressTicks = 0;
      state.lastProgressPosition = { ...combatant.position };
      if (state.noProgressTicks >= BALANCED_AI_CONFIG.tacticalNoProgressTicks) {
        state.angularFailures += 1; state.reassessments += 1; state.noProgressTicks = 0;
        transition(combatant, "RECOVER_REASSESS", match.tick, match.configuration.rules.tickRate); clearIntent(combatant); continue;
      }
    }
    if (!stale && match.tick < state.commitmentUntilTick && state.targetId === memory.targetId) continue;

    const envelope = calculateEngagementEnvelope(combatant), currentDistance = distance(combatant.position, memory.lastKnownPosition);
    const candidates = angularCandidates(match, combatant, memory);
    const mobilityRatio = maximumSpeed(combatant) / Math.max(1, envelope.bestDistance) / Math.max(1e-9, turnRate(combatant));
    let mode = evaluateBalancedTacticalMode({ hasTarget: true, angularCandidateAvailable: candidates.length > 0 && state.angularFailures === 0, withinEnvelope: currentDistance >= envelope.preferredMinimum && currentDistance <= envelope.preferredMaximum, angularMobilityRatio: mobilityRatio, nonFrontArmorDeficitFraction: armorDeficit(combatant), heatCritical: combatant.heat.state === "CRITICAL" });
    if (state.mode === "RECOVER_REASSESS" && !stale && match.tick < state.commitmentUntilTick) mode = "RECOVER_REASSESS";
    transition(combatant, mode, match.tick, match.configuration.rules.tickRate);
    state.targetId = memory.targetId; state.targetSnapshotPosition = { ...memory.lastKnownPosition }; state.targetSnapshotFacingRadians = memory.lastKnownFacingRadians;
    if (mode === "ANGULAR_POSITIONING") {
      state.angularAttempts += 1; state.angularObjective = { ...candidates[0]!.position }; state.lastProgressPosition = { ...combatant.position }; state.noProgressTicks = 0;
      combatant.ai.facingIntentRadians = Math.atan2(memory.lastKnownPosition.y - combatant.position.y, memory.lastKnownPosition.x - combatant.position.x);
    } else if (mode === "FACING_PRESERVATION") {
      delete state.angularObjective;
      combatant.ai.facingIntentRadians = Math.atan2(memory.lastKnownPosition.y - combatant.position.y, memory.lastKnownPosition.x - combatant.position.x);
    } else clearIntent(combatant);
  }
}
