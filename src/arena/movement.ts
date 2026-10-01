import { MOVEMENT_CONFIG } from "../content/movement.js";
import type { CombatantState } from "../domain/combatant.js";
import type { MatchState } from "../domain/match.js";
import type { MutableVector2, Vector2 } from "../domain/vector.js";
import type { ArenaDefinition } from "../domain/arena.js";
import { compareIds, type CombatantId } from "../domain/ids.js";
import { MatchPhase } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import {
  distance,
  distanceSquared,
  GEOMETRY_EPSILON,
  normalizeAngleRadians,
} from "./geometry.js";
import { positionValidForRadius, segmentClearForRadius } from "./path-clearance.js";
import { findPath } from "./pathfinding.js";

export function maximumSpeed(combatant: CombatantState): number {
  return combatant.configuration.chassis.relativeSpeed * MOVEMENT_CONFIG.speedUnitsPerRelativePoint;
}

export function turnRate(combatant: CombatantState): number {
  return combatant.configuration.chassis.relativeTurnRate * MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint;
}

export function shortestSignedAngleDifference(from: number, to: number): number {
  return normalizeAngleRadians(to - from);
}

export function turnToward(from: number, to: number, maximumDelta: number): number {
  const difference = shortestSignedAngleDifference(from, to);
  const delta = Math.max(-maximumDelta, Math.min(maximumDelta, difference));
  return normalizeAngleRadians(from + delta);
}

export interface SharedAuthorityResolution {
  readonly facing: number;
  readonly rotationFraction: number;
  readonly translationFraction: number;
  readonly rotationUsed: number;
  readonly translationBudget: number;
}

/** Production facing intent shares one normalized tick opportunity with forward translation. */
export function resolveSharedAuthority(
  facing: number,
  facingIntent: number,
  rotationOpportunity: number,
  translationOpportunity: number,
): SharedAuthorityResolution {
  const error = Math.abs(shortestSignedAngleDifference(facing, facingIntent));
  const rotationFraction = rotationOpportunity > 0 ? Math.min(1, error / rotationOpportunity) : 0;
  const nextFacing = turnToward(facing, facingIntent, rotationOpportunity);
  const translationFraction = 1 - rotationFraction;
  return Object.freeze({
    facing: nextFacing,
    rotationFraction,
    translationFraction,
    rotationUsed: Math.abs(shortestSignedAngleDifference(facing, nextFacing)),
    translationBudget: translationOpportunity * translationFraction,
  });
}

/** A non-final waypoint may be accepted early only when its following segment is executable from the actual position. */
export function canAdvanceToNextWaypoint(
  arena: ArenaDefinition,
  actualPosition: Vector2,
  nextWaypoint: Vector2,
  radius: number,
): boolean {
  return segmentClearForRadius(arena, actualPosition, nextWaypoint, radius);
}

function freshDiagnostics() {
  return {
    pathRequests: 1,
    pathFailures: 0,
    replans: 0,
    blockedTicks: 0,
    recoveryAttempts: 0,
  };
}

export function setMovementObjective(
  match: MatchState,
  combatantId: CombatantId,
  objective: Vector2,
): boolean {
  const combatant = match.combatants.find(({ id }) => id === combatantId);
  if (combatant?.position === undefined) throw new Error(`Unknown or unplaced combatant ${combatantId}`);
  const path = findPath(match.configuration.arena, combatant.position, objective, combatant.configuration.chassis.collisionRadius);
  const diagnostics = freshDiagnostics();
  if (path === undefined) {
    diagnostics.pathFailures = 1;
    combatant.navigation = {
      objective: { ...objective }, path: [], waypointIndex: 0, status: "UNREACHABLE",
      previousWaypointDistance: 0, consecutiveBlockedTicks: 0,
      retryAfterTick: match.tick + MOVEMENT_CONFIG.failedRetryTicks,
      diagnostics,
    };
    emitEvent(match, "PATHFINDING_FAILED", { combatantId, objective: { ...objective }, reason: "INVALID_OR_UNREACHABLE" });
    return false;
  }
  combatant.navigation = {
    objective: { ...objective }, path: path.map((point) => ({ ...point })), waypointIndex: 0,
    status: "MOVING", consecutiveBlockedTicks: 0,
    previousWaypointDistance: distance(combatant.position, path[0]!), retryAfterTick: 0, diagnostics,
  };
  emitEvent(match, "MOVEMENT_INTENT_CHANGED", { combatantId, objective: { ...objective }, path: path.map((point) => ({ ...point })) });
  return true;
}

interface Proposal {
  readonly combatant: CombatantState;
  readonly start: Vector2;
  position: MutableVector2;
  facing: number;
  progressExpected: boolean;
  authority?: {
    readonly rotationOpportunity: number;
    readonly rotationUsed: number;
    readonly translationOpportunity: number;
    readonly translationBudgetAvailable: number;
  };
}

function propose(match: MatchState, combatant: CombatantState): Proposal {
  const start = { ...combatant.position! };
  let facing = combatant.facingRadians ?? 0;
  let authority: Proposal["authority"];
  if (combatant.ai.facingIntentRadians !== undefined) {
    const rotationOpportunity = turnRate(combatant) / match.configuration.rules.tickRate;
    const translationOpportunity = maximumSpeed(combatant) / match.configuration.rules.tickRate;
    const shared = resolveSharedAuthority(facing, combatant.ai.facingIntentRadians, rotationOpportunity, translationOpportunity);
    authority = {
      rotationOpportunity,
      rotationUsed: shared.rotationUsed,
      translationOpportunity,
      translationBudgetAvailable: shared.translationBudget,
    };
    facing = shared.facing;
  }
  const navigation = combatant.navigation;
  if (navigation?.status !== "MOVING") return { combatant, start, position: { ...start }, facing, progressExpected: false, ...(authority ? { authority } : {}) };
  const waypoint = navigation.path[navigation.waypointIndex];
  if (waypoint === undefined) return { combatant, start, position: { ...start }, facing, progressExpected: false, ...(authority ? { authority } : {}) };
  const deltaX = waypoint.x - start.x;
  const deltaY = waypoint.y - start.y;
  const waypointDistance = Math.hypot(deltaX, deltaY);
  const isFinalWaypoint = navigation.waypointIndex === navigation.path.length - 1;
  const nextWaypoint = navigation.path[navigation.waypointIndex + 1];
  const mayAdvanceEarly = !isFinalWaypoint && nextWaypoint !== undefined &&
    canAdvanceToNextWaypoint(match.configuration.arena, start, nextWaypoint,
      combatant.configuration.chassis.collisionRadius);
  const stopTolerance = isFinalWaypoint ? MOVEMENT_CONFIG.arrivalTolerance :
    mayAdvanceEarly ? MOVEMENT_CONFIG.waypointTolerance : GEOMETRY_EPSILON;
  if (waypointDistance <= stopTolerance) return { combatant, start, position: { ...start }, facing, progressExpected: false, ...(authority ? { authority } : {}) };
  const desired = Math.atan2(deltaY, deltaX);
  if (authority === undefined) facing = turnToward(facing, desired, turnRate(combatant) / match.configuration.rules.tickRate);
  const headingError = Math.abs(shortestSignedAngleDifference(facing, desired));
  if (headingError > MOVEMENT_CONFIG.headingMoveThresholdRadians) return { combatant, start, position: { ...start }, facing, progressExpected: false, ...(authority ? { authority } : {}) };
  const step = Math.min(authority?.translationBudgetAvailable ?? maximumSpeed(combatant) / match.configuration.rules.tickRate, waypointDistance);
  if (step < MOVEMENT_CONFIG.blockedProgressEpsilon) return { combatant, start, position: { ...start }, facing, progressExpected: false, ...(authority ? { authority } : {}) };
  const position = { x: start.x + Math.cos(facing) * step, y: start.y + Math.sin(facing) * step };
  const radius = combatant.configuration.chassis.collisionRadius;
  if (!positionValidForRadius(match.configuration.arena, position, radius) ||
      !segmentClearForRadius(match.configuration.arena, start, position, radius)) {
    // A facing-directed forward step can disagree with the path segment even
    // though the navigation route itself is valid. Clearance still rejects
    // that physical step, but regenerating the identical route cannot resolve
    // the facing/path conflict and must not be treated as path blockage.
    return { combatant, start, position: { ...start }, facing, progressExpected: authority === undefined, ...(authority ? { authority } : {}) };
  }
  return { combatant, start, position, facing, progressExpected: true, ...(authority ? { authority } : {}) };
}

function pairFallbackDirection(left: CombatantState, right: CombatantState): Vector2 {
  return compareIds(left.id, right.id) <= 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
}

function applyLocalAvoidance(match: MatchState, proposals: Proposal[]): void {
  const influences = new Map<CombatantId, MutableVector2>(proposals.map(({ combatant }) => [combatant.id, { x: 0, y: 0 }]));
  for (let leftIndex = 0; leftIndex < proposals.length; leftIndex += 1) {
    const left = proposals[leftIndex]!;
    for (let rightIndex = leftIndex + 1; rightIndex < proposals.length; rightIndex += 1) {
      const right = proposals[rightIndex]!;
      const minimum = left.combatant.configuration.chassis.collisionRadius + right.combatant.configuration.chassis.collisionRadius + MOVEMENT_CONFIG.localAvoidanceClearance;
      if (distance(left.position, right.position) >= minimum) continue;
      for (const proposal of [left, right]) {
        const dx = proposal.position.x - proposal.start.x;
        const dy = proposal.position.y - proposal.start.y;
        const length = Math.hypot(dx, dy);
        if (length <= GEOMETRY_EPSILON) continue;
        const influence = influences.get(proposal.combatant.id)!;
        // Each mover steers to its own left. Opposing movers therefore pass on
        // opposite world-space sides without an ID-selected winner.
        influence.x += -dy / length;
        influence.y += dx / length;
      }
    }
  }
  for (const proposal of proposals) {
    const influence = influences.get(proposal.combatant.id)!;
    if (Math.hypot(influence.x, influence.y) <= GEOMETRY_EPSILON) continue;
    const dx = proposal.position.x - proposal.start.x;
    const dy = proposal.position.y - proposal.start.y;
    const step = Math.hypot(dx, dy);
    if (step <= GEOMETRY_EPSILON) continue;
    const combinedX = dx + influence.x * step * 0.75;
    const combinedY = dy + influence.y * step * 0.75;
    const combinedLength = Math.hypot(combinedX, combinedY);
    const candidate = {
      x: proposal.start.x + combinedX / combinedLength * step,
      y: proposal.start.y + combinedY / combinedLength * step,
    };
    const radius = proposal.combatant.configuration.chassis.collisionRadius;
    if (positionValidForRadius(match.configuration.arena, candidate, radius) &&
        segmentClearForRadius(match.configuration.arena, proposal.start, candidate, radius)) {
      proposal.position = candidate;
    }
  }
}

function separate(match: MatchState, proposals: Proposal[]): void {
  for (let iteration = 0; iteration < MOVEMENT_CONFIG.separationIterations; iteration += 1) {
    const corrections = new Map<CombatantId, MutableVector2>(proposals.map(({ combatant }) => [combatant.id, { x: 0, y: 0 }]));
    let foundOverlap = false;
    for (let leftIndex = 0; leftIndex < proposals.length; leftIndex += 1) {
      const left = proposals[leftIndex]!;
      for (let rightIndex = leftIndex + 1; rightIndex < proposals.length; rightIndex += 1) {
        const right = proposals[rightIndex]!;
        const minimum = left.combatant.configuration.chassis.collisionRadius + right.combatant.configuration.chassis.collisionRadius;
        const dx = right.position.x - left.position.x;
        const dy = right.position.y - left.position.y;
        const actual = Math.hypot(dx, dy);
        if (actual >= minimum - GEOMETRY_EPSILON) continue;
        foundOverlap = true;
        const direction = actual > GEOMETRY_EPSILON ? { x: dx / actual, y: dy / actual } : pairFallbackDirection(left.combatant, right.combatant);
        const half = (minimum - actual + MOVEMENT_CONFIG.separationClearance) / 2;
        const leftCorrection = corrections.get(left.combatant.id)!;
        const rightCorrection = corrections.get(right.combatant.id)!;
        leftCorrection.x -= direction.x * half; leftCorrection.y -= direction.y * half;
        rightCorrection.x += direction.x * half; rightCorrection.y += direction.y * half;
      }
    }
    if (!foundOverlap) return;
    for (const proposal of proposals) {
      const correction = corrections.get(proposal.combatant.id)!;
      const candidate = { x: proposal.position.x + correction.x, y: proposal.position.y + correction.y };
      const radius = proposal.combatant.configuration.chassis.collisionRadius;
      if (positionValidForRadius(match.configuration.arena, candidate, radius) &&
          segmentClearForRadius(match.configuration.arena, proposal.start, candidate, radius)) {
        proposal.position = candidate;
      }
    }
  }
}

function clampProposalSpeeds(match: MatchState, proposals: Proposal[]): void {
  for (const proposal of proposals) {
    const dx = proposal.position.x - proposal.start.x;
    const dy = proposal.position.y - proposal.start.y;
    const length = Math.hypot(dx, dy);
    const maximumStep = maximumSpeed(proposal.combatant) / match.configuration.rules.tickRate;
    if (length <= maximumStep || length <= GEOMETRY_EPSILON) continue;
    proposal.position = {
      x: proposal.start.x + dx / length * maximumStep,
      y: proposal.start.y + dy / length * maximumStep,
    };
  }
}

function replan(match: MatchState, combatant: CombatantState): void {
  const navigation = combatant.navigation!;
  navigation.diagnostics.replans += 1;
  navigation.diagnostics.recoveryAttempts += 1;
  navigation.diagnostics.pathRequests += 1;
  const path = findPath(match.configuration.arena, combatant.position!, navigation.objective, combatant.configuration.chassis.collisionRadius);
  if (path === undefined) {
    navigation.status = "UNREACHABLE";
    navigation.path = [];
    navigation.waypointIndex = 0;
    navigation.retryAfterTick = match.tick + MOVEMENT_CONFIG.failedRetryTicks;
    navigation.diagnostics.pathFailures += 1;
    emitEvent(match, "PATHFINDING_FAILED", { combatantId: combatant.id, objective: { ...navigation.objective }, reason: "REPLAN_FAILED" });
  } else {
    navigation.path = path.map((point) => ({ ...point }));
    navigation.waypointIndex = 0;
    navigation.previousWaypointDistance = distance(combatant.position!, path[0]!);
    navigation.consecutiveBlockedTicks = 0;
  }
}

function updateNavigation(match: MatchState, proposal: Proposal): void {
  const { combatant } = proposal;
  const navigation = combatant.navigation;
  if (navigation === undefined) return;
  if (navigation.status === "UNREACHABLE" && navigation.retryAfterTick !== undefined && match.tick >= navigation.retryAfterTick) {
    replan(match, combatant);
    return;
  }
  if (navigation.status !== "MOVING") return;
  let waypoint = navigation.path[navigation.waypointIndex];
  while (waypoint !== undefined && navigation.waypointIndex < navigation.path.length - 1 &&
         distance(combatant.position!, waypoint) <= MOVEMENT_CONFIG.waypointTolerance &&
         canAdvanceToNextWaypoint(match.configuration.arena, combatant.position!,
           navigation.path[navigation.waypointIndex + 1]!, combatant.configuration.chassis.collisionRadius)) {
    navigation.waypointIndex += 1;
    waypoint = navigation.path[navigation.waypointIndex];
  }
  if (distance(combatant.position!, navigation.objective) <= MOVEMENT_CONFIG.arrivalTolerance) {
    combatant.velocity = { x: 0, y: 0 };
    navigation.status = "ARRIVED";
    navigation.consecutiveBlockedTicks = 0;
    emitEvent(match, "MOVEMENT_INTENT_CHANGED", { combatantId: combatant.id, objective: { ...navigation.objective }, status: "ARRIVED" });
    return;
  }
  if (waypoint === undefined) {
    replan(match, combatant);
    return;
  }
  const currentDistance = distance(combatant.position!, waypoint);
  const previous = navigation.previousWaypointDistance ?? currentDistance;
  const requested = distanceSquared(combatant.position!, navigation.objective) > MOVEMENT_CONFIG.arrivalTolerance ** 2;
  if (requested && proposal.progressExpected && previous - currentDistance < MOVEMENT_CONFIG.blockedProgressEpsilon) {
    navigation.consecutiveBlockedTicks += 1;
    navigation.diagnostics.blockedTicks += 1;
  } else {
    navigation.consecutiveBlockedTicks = 0;
  }
  navigation.previousWaypointDistance = currentDistance;
  if (navigation.consecutiveBlockedTicks >= MOVEMENT_CONFIG.blockedReplanTicks) replan(match, combatant);
}

export function stepMovement(match: MatchState): void {
  if (match.phase !== MatchPhase.ACTIVE && match.phase !== MatchPhase.ESCALATION) return;
  const participants = match.combatants
    .filter((combatant) => combatant.lifecycle === "ACTIVE" && combatant.position !== undefined)
    .sort((left, right) => compareIds(left.id, right.id));
  if (!participants.some(({ navigation }) => navigation !== undefined)) return;
  const proposals = participants.map((combatant) => propose(match, combatant));
  applyLocalAvoidance(match, proposals);
  separate(match, proposals);
  clampProposalSpeeds(match, proposals);
  for (const proposal of proposals) {
    const { combatant, start } = proposal;
    combatant.position = { ...proposal.position };
    combatant.facingRadians = proposal.facing;
    combatant.velocity = {
      x: (proposal.position.x - start.x) * match.configuration.rules.tickRate,
      y: (proposal.position.y - start.y) * match.configuration.rules.tickRate,
    };
    if (proposal.authority !== undefined) {
      const d = combatant.ai.movementAuthority, actual = distance(start, proposal.position);
      d.samples += 1;
      d.rotationOpportunity += proposal.authority.rotationOpportunity;
      d.rotationUsed += proposal.authority.rotationUsed;
      d.translationOpportunity += proposal.authority.translationOpportunity;
      d.translationBudgetAvailable += proposal.authority.translationBudgetAvailable;
      d.translationUsed += actual;
      d.translationForfeitedByFacing += proposal.authority.translationOpportunity - proposal.authority.translationBudgetAvailable;
      if (actual <= GEOMETRY_EPSILON) d.zeroTranslationFacingTicks += 1;
    }
  }
  for (const proposal of proposals) updateNavigation(match, proposal);
}
