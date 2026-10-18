import type { CombatantActivatedPayload } from "../domain/event.js";
import { MatchPhase, type MatchState, type MatchStepInput } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import { compareIds } from "../domain/ids.js";
import { finishMatch, transitionMatch } from "./state-machine.js";
import { stepMovement } from "../arena/movement.js";
import { stepThermal } from "../combat/thermal-update.js";
import { gatherFiringIntents } from "../combat/firing.js";
import { advanceAndResolveAttacks, commitFiringIntents } from "../combat/attacks.js";
import { finalizeCombatOutcome } from "../combat/damage.js";
import { stepBalancedTargeting } from "../ai/balanced-targeting.js";
import { stepBalancedPositioning } from "../ai/balanced-positioning.js";
import { gatherBalancedFiringIntents } from "../ai/balanced-fire-control.js";
import { stepBalancedSearch } from "../ai/balanced-search.js";
import { stepBalancedTactics } from "../ai/balanced-tactics.js";
import { finalizeTelemetry, samplePostResolutionTelemetry } from "../telemetry/accumulator.js";

export const APPROVED_FUTURE_TICK_PHASES = Object.freeze([
  "state-transitions",
  "perception",
  "scheduled-ai-reevaluation",
  "turning-and-movement-proposals",
  "movement-constraints-and-separation",
  "thermal-update",
  "cooldown-readiness",
  "fire-control-evaluation",
  "commit-firing-intents",
  "advance-attacks-and-projectiles",
  "resolve-attacks",
  "damage-and-destruction",
  "winner-and-placement",
  "telemetry-sampling",
  "timeout-check",
] as const);

function activateAllCombatants(match: MatchState): void {
  const ordered = [...match.combatants].sort((left, right) =>
    compareIds(left.id, right.id),
  );
  for (const combatant of ordered) {
    combatant.lifecycle = "ACTIVE";
    combatant.activationTick = match.tick;
    combatant.ai.nextDecisionTick = match.tick + match.configuration.rules.aiDecisionIntervalTicks;
    const telemetry = match.telemetry.combatants.find(
      (item) => item.combatantId === combatant.id,
    );
    if (telemetry !== undefined) {
      telemetry.activationTick = match.tick;
    }
    emitEvent<CombatantActivatedPayload>(match, "COMBATANT_ACTIVATED", {
      combatantId: combatant.id,
      activationTick: match.tick,
    });
  }
}

export type MatchMovementStep = (match: MatchState) => void;

/** Experimental harness seam. Production callers use stepMatch and its fixed production movement step. */
export function stepMatchWithMovement(match: MatchState, input: MatchStepInput, movementStep: MatchMovementStep): void {
  if (match.phase === MatchPhase.FINISHED) {
    throw new Error("Cannot step a finished match");
  }
  match.tick += 1;

  if (match.phase === MatchPhase.INITIALIZING) {
    transitionMatch(match, MatchPhase.DEPLOYMENT);
    return;
  }

  if (
    match.phase === MatchPhase.DEPLOYMENT &&
    match.tick >= match.phaseEnteredTick + match.configuration.rules.deploymentDurationTicks
  ) {
    transitionMatch(match, MatchPhase.ACTIVE);
    match.activeStartTick = match.tick;
    activateAllCombatants(match);
  }

  if (
    match.phase === MatchPhase.ACTIVE &&
    match.activeStartTick !== undefined &&
    match.tick >=
      match.activeStartTick + match.configuration.rules.escalationAfterActiveTicks
  ) {
    transitionMatch(match, MatchPhase.ESCALATION);
    match.escalationStartTick = match.tick;
    match.telemetry.escalationTriggered = true;
    emitEvent(match, "MATCH_ESCALATED", { escalationTick: match.tick });
  }

  const mode = input.fireControlMode ?? "SCRIPTED";
  const tacticalIds = new Set(match.combatants.filter((item) => item.lifecycle === "ACTIVE" && match.tick >= item.ai.nextDecisionTick).map((item) => item.id));
  stepBalancedTargeting(match);
  if (mode === "BALANCED_AUTONOMOUS") {
    stepBalancedTactics(match, tacticalIds);
    stepBalancedSearch(match, tacticalIds);
    stepBalancedPositioning(match, tacticalIds);
  }
  movementStep(match);
  stepThermal(match);
  if (mode !== "SCRIPTED" && (input.firingRequests?.length ?? 0) > 0) throw new Error("Firing requests require SCRIPTED mode");
  const intents = mode === "BALANCED_AUTONOMOUS" ? gatherBalancedFiringIntents(match) :
    mode === "NONE" ? [] : gatherFiringIntents(match, input.firingRequests ?? []);
  commitFiringIntents(match, intents);
  advanceAndResolveAttacks(match);
  finalizeCombatOutcome(match);
  samplePostResolutionTelemetry(match);

  if (match.finishedTick !== undefined) { finalizeTelemetry(match); return; }

  if (
    (match.phase === MatchPhase.ACTIVE || match.phase === MatchPhase.ESCALATION) &&
    match.activeStartTick !== undefined &&
    match.tick >=
      match.activeStartTick + match.configuration.rules.hardTimeoutAfterActiveTicks
  ) {
    finishMatch(match, { reason: "HARD_TIMEOUT" });
    finalizeTelemetry(match);
  }
}

export function stepMatch(match: MatchState, input: MatchStepInput = {}): void {
  stepMatchWithMovement(match, input, stepMovement);
}
