import type { CombatantId, MatchId, SpawnId } from "./ids.js";

export interface CombatantTelemetryFoundation {
  readonly combatantId: CombatantId;
  readonly spawnId: SpawnId;
  activationTick?: number;
  destructionTick?: number;
  simultaneousEliminationGroupId?: string;
  placement?: number;
}

export interface MatchTelemetryFoundation {
  readonly matchId: MatchId;
  readonly seed: string;
  startedTick: number;
  finishedTick?: number;
  escalationTriggered: boolean;
  hardTimeout: boolean;
  winnerId?: CombatantId;
  readonly combatants: CombatantTelemetryFoundation[];
}
