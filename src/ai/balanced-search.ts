import { distance } from "../arena/geometry.js";
import { findPath } from "../arena/pathfinding.js";
import { positionValidForRadius } from "../arena/path-clearance.js";
import { setMovementObjective } from "../arena/movement.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import type { CombatantState } from "../domain/combatant.js";
import type { SearchEndedPayload, SearchObjectivePayload, SearchStartedPayload } from "../domain/event.js";
import { compareIds } from "../domain/ids.js";
import type { MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { emitEvent } from "../events/event-emitter.js";

function hasUsableMemory(match: MatchState, combatant: CombatantState): boolean {
  return combatant.ai.targetMemories.some((memory) =>
    findPath(match.configuration.arena, combatant.position!, memory.lastKnownPosition,
      combatant.configuration.chassis.collisionRadius) !== undefined);
}

function searchPoints(match: MatchState): readonly Vector2[] {
  return [...match.configuration.arena.spawns]
    .sort((left, right) => compareIds(left.id, right.id))
    .map((spawn) => ({ ...spawn.position }));
}

function endSearch(match: MatchState, combatant: CombatantState): void {
  const search = combatant.ai.search;
  if (search === undefined) return;
  emitEvent<SearchEndedPayload>(match, "SEARCH_ENDED", {
    combatantId: combatant.id,
    reason: "TARGET_REACQUIRED",
    durationTicks: match.tick - search.startedTick,
  });
  delete combatant.ai.search;
}

function chooseNextObjective(match: MatchState, combatant: CombatantState): void {
  const search = combatant.ai.search!;
  const points = searchPoints(match);
  for (let offset = 1; offset <= points.length; offset += 1) {
    const cursor = (search.objectiveCursor + offset) % points.length;
    const candidate = points[cursor]!;
    if (distance(combatant.position!, candidate) <= MOVEMENT_CONFIG.arrivalTolerance) continue;
    if (!positionValidForRadius(match.configuration.arena, candidate, combatant.configuration.chassis.collisionRadius)) continue;
    if (findPath(match.configuration.arena, combatant.position!, candidate,
      combatant.configuration.chassis.collisionRadius) === undefined) continue;
    if (!setMovementObjective(match, combatant.id, candidate)) continue;
    search.objectiveCursor = cursor;
    search.objective = { ...candidate };
    combatant.ai.movementObjective = { ...candidate };
    emitEvent<SearchObjectivePayload>(match, "SEARCH_OBJECTIVE_SELECTED", {
      combatantId: combatant.id, objective: { ...candidate }, objectiveCursor: cursor,
    });
    return;
  }
  delete search.objective;
  delete combatant.ai.movementObjective;
}

/** Advances the provisional arena-spawns-v1 search patrol without enemy location knowledge or RNG. */
export function stepBalancedSearch(match: MatchState, tacticalIds: ReadonlySet<string>): void {
  const ordered = [...match.combatants].sort((left, right) => compareIds(left.id, right.id));
  for (const combatant of ordered) {
    if (combatant.lifecycle !== "ACTIVE" || combatant.position === undefined) continue;
    if (combatant.ai.currentTargetId !== undefined) { endSearch(match, combatant); continue; }
    if (!tacticalIds.has(combatant.id)) continue;
    const enemies = ordered.filter((enemy) => enemy.id !== combatant.id && enemy.lifecycle === "ACTIVE");
    if (enemies.length === 0 || hasUsableMemory(match, combatant)) continue;

    if (combatant.ai.search === undefined) {
      const rank = ordered.findIndex((item) => item.id === combatant.id);
      combatant.ai.search = { startedTick: match.tick, objectiveCursor: rank - 1 };
      emitEvent<SearchStartedPayload>(match, "SEARCH_STARTED", { combatantId: combatant.id, enemyCount: enemies.length });
    }

    const navigation = combatant.navigation;
    if (combatant.ai.search.objective !== undefined && navigation?.status === "MOVING") continue;
    if (combatant.ai.search.objective !== undefined && navigation?.status === "ARRIVED") {
      emitEvent<SearchObjectivePayload>(match, "SEARCH_OBJECTIVE_REACHED", {
        combatantId: combatant.id,
        objective: { ...combatant.ai.search.objective },
        objectiveCursor: combatant.ai.search.objectiveCursor,
      });
    }
    chooseNextObjective(match, combatant);
  }
}
