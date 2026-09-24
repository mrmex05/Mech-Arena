import type { MatchSnapshot, MatchState } from "../domain/match.js";
import { compareIds } from "../domain/ids.js";
import { canonicalSha256 } from "./hashes.js";

export function createMatchSnapshot(match: MatchState): MatchSnapshot {
  const combatants = structuredClone(match.combatants).sort((left, right) =>
    compareIds(left.id, right.id),
  );
  const attacks = structuredClone(match.attacks).sort((left, right) =>
    compareIds(left.id, right.id),
  );
  const projectiles = structuredClone(match.projectiles).sort((left, right) =>
    compareIds(left.id, right.id),
  );
  const damageContributions = structuredClone(match.damageContributions).sort((left, right) =>
    compareIds(left.attackerId, right.attackerId) || compareIds(left.targetId, right.targetId),
  );

  return {
    id: match.id,
    tick: match.tick,
    phase: match.phase,
    phaseEnteredTick: match.phaseEnteredTick,
    ...(match.activeStartTick === undefined
      ? {}
      : { activeStartTick: match.activeStartTick }),
    ...(match.escalationStartTick === undefined
      ? {}
      : { escalationStartTick: match.escalationStartTick }),
    ...(match.finishedTick === undefined ? {} : { finishedTick: match.finishedTick }),
    eventSequence: match.eventSequence,
    combatants,
    attacks,
    projectiles,
    damageContributions,
    rngState: [...match.rngState],
    rngDrawCount: match.rngDrawCount,
  };
}

export function hashFinalState(match: MatchState): string {
  return canonicalSha256(createMatchSnapshot(match));
}
