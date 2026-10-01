import { distance } from "../arena/geometry.js";
import { hasDirectLineOfSight } from "../arena/line-of-sight.js";
import { findPath } from "../arena/pathfinding.js";
import { BALANCED_AI_CONFIG, type BalancedAiConfiguration } from "../content/balanced-ai.js";
import type { CombatantState } from "../domain/combatant.js";
import type { TargetDecisionReason, TargetMemory } from "../domain/ai-state.js";
import type { TargetLostPayload, TargetSelectedPayload } from "../domain/event.js";
import { compareIds, type CombatantId } from "../domain/ids.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import type { WeaponDefinition } from "../domain/weapon.js";
import { emitEvent } from "../events/event-emitter.js";
import { DeterministicRng } from "../core/prng.js";
import { secondsToTicks } from "../core/time.js";
import { rangeEffectiveness } from "../combat/range.js";

export interface TargetScore {
  readonly targetId: CombatantId;
  readonly knownPosition: Vector2;
  readonly visible: boolean;
  readonly accessibility: number;
  readonly loadoutUtility: number;
  readonly travelEfficiency: number;
  readonly incomingThreatBonus: number;
  readonly score: number;
}

function pathLength(start: Vector2, path: readonly Vector2[]): number {
  let total = 0;
  let cursor = start;
  for (const point of path) { total += distance(cursor, point); cursor = point; }
  return total;
}

function definitions(combatant: CombatantState): WeaponDefinition[] {
  return combatant.configuration.equipment
    .filter((item) => item.definition.kind === "weapon")
    .map((item) => item.definition as WeaponDefinition);
}

export function calculateLoadoutUtility(combatant: CombatantState, knownDistance: number): number {
  const weapons = definitions(combatant);
  const maximum = weapons.reduce((sum, weapon) => sum + weapon.damage / weapon.cooldownSeconds * weapon.baseAccuracy, 0);
  if (maximum <= 0) return 0;
  const expected = weapons.reduce((sum, weapon) => sum +
    weapon.damage / weapon.cooldownSeconds * weapon.baseAccuracy * rangeEffectiveness(weapon.rangeProfile, knownDistance), 0);
  return Math.max(0, Math.min(1, expected / maximum));
}

function memoryFor(observer: CombatantState, targetId: CombatantId): TargetMemory | undefined {
  return observer.ai.targetMemories.find((memory) => memory.targetId === targetId);
}

function updatePerception(match: MatchState, observer: CombatantState, refreshVisible: boolean): void {
  const duration = secondsToTicks(BALANCED_AI_CONFIG.targetMemorySeconds, match.configuration.rules.tickRate);
  if (refreshVisible) {
    for (const enemy of [...match.combatants].sort((a, b) => compareIds(a.id, b.id))) {
      if (enemy.id === observer.id || enemy.lifecycle !== "ACTIVE" || enemy.position === undefined) continue;
      if (!hasDirectLineOfSight(match.configuration.arena, observer.position!, enemy.position)) continue;
      const existing = memoryFor(observer, enemy.id);
      const snapshot = {
        targetId: enemy.id,
        lastKnownPosition: { ...enemy.position },
        lastKnownVelocity: { ...(enemy.velocity ?? { x: 0, y: 0 }) },
        lastKnownFacingRadians: enemy.facingRadians ?? 0,
        lastVisibleTick: match.tick,
        expiresTick: match.tick + duration,
      };
      if (existing === undefined) observer.ai.targetMemories.push(snapshot);
      else Object.assign(existing, snapshot);
    }
  }
  observer.ai.targetMemories = observer.ai.targetMemories
    .filter((memory) => memory.expiresTick > match.tick &&
      match.combatants.some((enemy) => enemy.id === memory.targetId && enemy.lifecycle === "ACTIVE"))
    .sort((a, b) => compareIds(a.targetId, b.targetId));
}

function updateThreatEvidence(match: MatchState, observer: CombatantState): boolean {
  const duration = secondsToTicks(BALANCED_AI_CONFIG.recentAttackEvidenceSeconds, match.configuration.rules.tickRate);
  let received = false;
  for (let index = observer.ai.lastProcessedThreatEventSequence; index < match.events.length; index += 1) {
    const event = match.events[index]!;
    if (event.type !== "WEAPON_GROUP_FIRED") continue;
    const payload = event.payload as { attackerId: CombatantId; targetId: CombatantId };
    if (payload.targetId !== observer.id) continue;
    received = true;
    const existing = observer.ai.incomingThreats.find((item) => item.attackerId === payload.attackerId);
    const evidence = { attackerId: payload.attackerId, lastAttackTick: event.tick, expiresTick: event.tick + duration };
    if (existing === undefined) observer.ai.incomingThreats.push(evidence);
    else Object.assign(existing, evidence);
  }
  observer.ai.lastProcessedThreatEventSequence = match.eventSequence;
  observer.ai.incomingThreats = observer.ai.incomingThreats
    .filter((evidence) => evidence.expiresTick > match.tick)
    .sort((a, b) => compareIds(a.attackerId, b.attackerId));
  return received;
}

export function scoreKnownTarget(
  match: MatchState,
  observer: CombatantState,
  memory: TargetMemory,
  config: BalancedAiConfiguration = BALANCED_AI_CONFIG,
): TargetScore {
  const visible = memory.lastVisibleTick === match.tick;
  const path = visible
    ? [{ ...memory.lastKnownPosition }]
    : findPath(match.configuration.arena, observer.position!, memory.lastKnownPosition, observer.configuration.chassis.collisionRadius);
  const accessibility = path === undefined ? 0 : 1;
  const travelDistance = path === undefined ? Number.POSITIVE_INFINITY : pathLength(observer.position!, path);
  const arenaDiagonal = Math.hypot(match.configuration.arena.width, match.configuration.arena.height);
  const travelEfficiency = path === undefined ? 0 : Math.max(0, 1 - travelDistance / arenaDiagonal);
  const knownDistance = distance(observer.position!, memory.lastKnownPosition);
  const loadoutUtility = calculateLoadoutUtility(observer, knownDistance);
  const evidence = observer.ai.incomingThreats.find((item) => item.attackerId === memory.targetId && item.expiresTick > match.tick);
  const incomingThreatBonus = visible && knownDistance <= config.threatDistance && evidence !== undefined
    ? config.incomingThreatBonus : 0;
  return Object.freeze({
    targetId: memory.targetId,
    knownPosition: { ...memory.lastKnownPosition },
    visible,
    accessibility,
    loadoutUtility,
    travelEfficiency,
    incomingThreatBonus,
    score: accessibility * config.accessibilityWeight + loadoutUtility * config.loadoutUtilityWeight +
      travelEfficiency * config.travelEfficiencyWeight + incomingThreatBonus,
  });
}

function candidates(match: MatchState, observer: CombatantState): TargetScore[] {
  return observer.ai.targetMemories
    .map((memory) => scoreKnownTarget(match, observer, memory))
    .filter((score) => score.accessibility > 0)
    .sort((a, b) => compareIds(a.targetId, b.targetId));
}

function chooseTop(match: MatchState, scores: readonly TargetScore[]): TargetScore | undefined {
  if (scores.length === 0) return undefined;
  const best = Math.max(...scores.map(({ score }) => score));
  const tied = scores.filter((candidate) => Math.abs(candidate.score - best) <= BALANCED_AI_CONFIG.scoreTieEpsilon);
  if (tied.length === 1) return tied[0];
  const rng = new DeterministicRng({ algorithm: "xoshiro128ss-v1", state: match.rngState, drawCount: match.rngDrawCount });
  const selected = tied[rng.nextUint32("target-score-tie") % tied.length]!;
  const snapshot = rng.snapshot(); match.rngState = snapshot.state; match.rngDrawCount = snapshot.drawCount;
  return selected;
}

function invalidReason(match: MatchState, observer: CombatantState, checkAccessibility: boolean): TargetLostPayload["reason"] | undefined {
  const id = observer.ai.currentTargetId;
  if (id === undefined) return undefined;
  const target = match.combatants.find((item) => item.id === id);
  if (target === undefined || target.lifecycle !== "ACTIVE") return "DESTROYED";
  const memory = memoryFor(observer, id);
  if (memory === undefined) return "MEMORY_EXPIRED";
  if (!checkAccessibility) return undefined;
  return findPath(match.configuration.arena, observer.position!, memory.lastKnownPosition, observer.configuration.chassis.collisionRadius) === undefined
    ? "UNREACHABLE" : undefined;
}

function select(match: MatchState, observer: CombatantState, target: TargetScore, reason: Exclude<TargetDecisionReason, "NO_VALID_TARGET">): void {
  const previousTargetId = observer.ai.currentTargetId;
  observer.ai.currentTargetId = target.targetId;
  observer.ai.commitmentStartedTick = match.tick;
  observer.ai.lastDecisionReason = reason;
  emitEvent<TargetSelectedPayload>(match, "TARGET_SELECTED", {
    combatantId: observer.id, targetId: target.targetId,
    ...(previousTargetId === undefined ? {} : { previousTargetId }), reason,
    commitmentStartedTick: match.tick,
  });
}

function clearInvalid(match: MatchState, observer: CombatantState, reason: TargetLostPayload["reason"]): void {
  const targetId = observer.ai.currentTargetId!;
  emitEvent<TargetLostPayload>(match, "TARGET_LOST", { combatantId: observer.id, targetId, reason });
  delete observer.ai.currentTargetId;
  delete observer.ai.commitmentStartedTick;
}

function decide(match: MatchState, observer: CombatantState, scheduled: boolean, checkAccessibility: boolean): void {
  const invalid = invalidReason(match, observer, checkAccessibility);
  if (invalid !== undefined) clearInvalid(match, observer, invalid);
  if (!scheduled && !checkAccessibility && invalid === undefined) return;
  const scores = candidates(match, observer);
  const current = scores.find((item) => item.targetId === observer.ai.currentTargetId);

  if (observer.ai.currentTargetId !== undefined && match.tick >= observer.ai.threatOverrideCooldownUntilTick) {
    const urgent = chooseTop(match, scores.filter((item) => item.incomingThreatBonus > 0));
    if (urgent !== undefined && urgent.targetId !== observer.ai.currentTargetId &&
        urgent.score - (current?.score ?? 0) >= BALANCED_AI_CONFIG.threatUrgencyMargin) {
      select(match, observer, urgent, "IMMEDIATE_THREAT_OVERRIDE");
      observer.ai.threatOverrideCooldownUntilTick = match.tick +
        secondsToTicks(BALANCED_AI_CONFIG.threatCooldownSeconds, match.configuration.rules.tickRate);
      return;
    }
  }

  if (!scheduled && invalid === undefined) return;
  const best = chooseTop(match, scores);
  if (observer.ai.currentTargetId === undefined) {
    if (best === undefined) observer.ai.lastDecisionReason = "NO_VALID_TARGET";
    else select(match, observer, best, invalid === undefined ? "INITIAL_ACQUISITION" : "CURRENT_TARGET_INVALID");
    return;
  }
  if (best === undefined || best.targetId === observer.ai.currentTargetId) return;
  const commitmentTicks = secondsToTicks(BALANCED_AI_CONFIG.commitmentSeconds, match.configuration.rules.tickRate);
  if (match.tick < (observer.ai.commitmentStartedTick ?? match.tick) + commitmentTicks) return;
  if (best.score - (current?.score ?? 0) >= BALANCED_AI_CONFIG.targetSwitchMargin) {
    select(match, observer, best, "ORDINARY_REPLACEMENT");
  }
}

export function stepBalancedTargeting(match: MatchState): void {
  if (match.phase !== MatchPhase.ACTIVE && match.phase !== MatchPhase.ESCALATION) return;
  for (const observer of [...match.combatants].sort((a, b) => compareIds(a.id, b.id))) {
    if (observer.lifecycle !== "ACTIVE" || observer.position === undefined) continue;
    const scheduled = match.tick >= observer.ai.nextDecisionTick;
    const receivedThreat = updateThreatEvidence(match, observer);
    updatePerception(match, observer, scheduled || receivedThreat);
    if (scheduled) {
      do observer.ai.nextDecisionTick += match.configuration.rules.aiDecisionIntervalTicks;
      while (observer.ai.nextDecisionTick <= match.tick);
    }
    decide(match, observer, scheduled, scheduled || receivedThreat);
  }
}
