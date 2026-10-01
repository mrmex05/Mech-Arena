import { distance } from "../arena/geometry.js";
import { positionValidForRadius } from "../arena/path-clearance.js";
import { findPath } from "../arena/pathfinding.js";
import { setMovementObjective } from "../arena/movement.js";
import { BALANCED_AI_CONFIG } from "../content/balanced-ai.js";
import type { CombatantState } from "../domain/combatant.js";
import type { MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { calculateEngagementEnvelope } from "./engagement-envelope.js";

function chooseObjective(match: MatchState, combatant: CombatantState, target: Vector2, radius: number): Vector2 | undefined {
  const base = Math.atan2(combatant.position!.y - target.y, combatant.position!.x - target.x);
  for (const offset of BALANCED_AI_CONFIG.positioningAngularOffsetsRadians) {
    const candidate = { x: target.x + Math.cos(base + offset) * radius, y: target.y + Math.sin(base + offset) * radius };
    if (!positionValidForRadius(match.configuration.arena, candidate, combatant.configuration.chassis.collisionRadius)) continue;
    if (findPath(match.configuration.arena, combatant.position!, candidate, combatant.configuration.chassis.collisionRadius) !== undefined) return candidate;
  }
  return undefined;
}

export function stepBalancedPositioning(match: MatchState, tacticalIds: ReadonlySet<string>): void {
  for (const combatant of match.combatants) {
    if (!tacticalIds.has(combatant.id) || combatant.lifecycle !== "ACTIVE" || combatant.position === undefined) continue;
    const memory = combatant.ai.targetMemories.find((item) => item.targetId === combatant.ai.currentTargetId);
    if (memory === undefined) continue;
    const envelope = calculateEngagementEnvelope(combatant);
    combatant.ai.engagementEnvelope = envelope;
    combatant.ai.lastPositioningTick = match.tick;
    const currentDistance = distance(combatant.position, memory.lastKnownPosition);
    if (combatant.ai.tactical.mode === "ANGULAR_POSITIONING" && combatant.ai.tactical.angularObjective !== undefined) {
      const objective = combatant.ai.tactical.angularObjective;
      if (!positionValidForRadius(match.configuration.arena, objective, combatant.configuration.chassis.collisionRadius) ||
          findPath(match.configuration.arena, combatant.position, objective, combatant.configuration.chassis.collisionRadius) === undefined) {
        combatant.ai.tactical.angularFailures += 1;
        combatant.ai.tactical.reassessments += 1;
        combatant.ai.tactical.mode = "RECOVER_REASSESS";
        combatant.ai.tactical.modeSinceTick = match.tick;
        delete combatant.ai.tactical.angularObjective;
        delete combatant.ai.facingIntentRadians;
      } else {
        combatant.ai.positioningMode = "HOLD";
        if (combatant.ai.movementObjective === undefined || distance(combatant.ai.movementObjective, objective) > BALANCED_AI_CONFIG.objectiveChangeToleranceWorldUnits) {
          if (setMovementObjective(match, combatant.id, objective)) combatant.ai.movementObjective = { ...objective };
        }
        continue;
      }
    }
    const mode = currentDistance > envelope.preferredMaximum ? "APPROACH" :
      currentDistance < envelope.preferredMinimum ? "RETREAT" : "HOLD";
    combatant.ai.positioningMode = mode;
    if (mode === "HOLD") { delete combatant.navigation; delete combatant.ai.movementObjective; continue; }
    const objective = chooseObjective(match, combatant, memory.lastKnownPosition, envelope.bestDistance);
    if (objective === undefined) continue;
    if (combatant.ai.movementObjective !== undefined &&
        distance(combatant.ai.movementObjective, objective) <= BALANCED_AI_CONFIG.objectiveChangeToleranceWorldUnits) continue;
    if (setMovementObjective(match, combatant.id, objective)) combatant.ai.movementObjective = { ...objective };
  }
}
