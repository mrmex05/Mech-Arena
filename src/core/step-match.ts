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

export function stepMatch(match: MatchState, input: MatchStepInput = {}): void {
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

  stepBalancedTargeting(match);
  // Stage 6A chooses targets only. Movement objectives remain external inputs.
  stepMovement(match);
  stepThermal(match);
  const intents = gatherFiringIntents(match, input.firingRequests ?? []);
  commitFiringIntents(match, intents);
  advanceAndResolveAttacks(match);
  finalizeCombatOutcome(match);

  if (match.finishedTick !== undefined) return;

  if (
    (match.phase === MatchPhase.ACTIVE || match.phase === MatchPhase.ESCALATION) &&
    match.activeStartTick !== undefined &&
    match.tick >=
      match.activeStartTick + match.configuration.rules.hardTimeoutAfterActiveTicks
  ) {
    finishMatch(match, { reason: "HARD_TIMEOUT" });
  }
}
