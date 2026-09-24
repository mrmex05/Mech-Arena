import type { MatchFinishedPayload, MatchStateChangedPayload } from "../domain/event.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";

const allowedTransitions: Readonly<Record<MatchPhase, readonly MatchPhase[]>> = {
  [MatchPhase.INITIALIZING]: [MatchPhase.DEPLOYMENT],
  [MatchPhase.DEPLOYMENT]: [MatchPhase.ACTIVE, MatchPhase.FINISHED],
  [MatchPhase.ACTIVE]: [MatchPhase.ESCALATION, MatchPhase.FINISHED],
  [MatchPhase.ESCALATION]: [MatchPhase.FINISHED],
  [MatchPhase.FINISHED]: [],
};

export function transitionMatch(match: MatchState, next: MatchPhase): void {
  const previous = match.phase;
  if (!allowedTransitions[previous].includes(next)) {
    throw new Error(`Invalid match transition: ${previous} -> ${next}`);
  }
  match.phase = next;
  match.phaseEnteredTick = match.tick;
  emitEvent<MatchStateChangedPayload>(match, "MATCH_STATE_CHANGED", {
    from: previous,
    to: next,
  });
}

export function finishMatch(
  match: MatchState,
  payload: MatchFinishedPayload,
): void {
  transitionMatch(match, MatchPhase.FINISHED);
  match.finishedTick = match.tick;
  match.telemetry.finishedTick = match.tick;
  match.telemetry.hardTimeout = payload.reason === "HARD_TIMEOUT";
  match.telemetry.finishReason = payload.reason;
  if (payload.winnerId !== undefined) {
    match.telemetry.winnerId = payload.winnerId;
  }
  emitEvent(match, "MATCH_FINISHED", payload);
}
