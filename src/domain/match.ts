import type { AttackState, ProjectileState } from "./attack.js";
import type { ArenaDefinition } from "./arena.js";
import type { CombatantConfiguration, CombatantState } from "./combatant.js";
import type { GameEvent } from "./event.js";
import type { MatchId } from "./ids.js";
import type { MatchTelemetryFoundation } from "./telemetry.js";
import type { VersionIdentities } from "./versions.js";
import type { ScriptedFiringRequest } from "./firing.js";
import type { DamageContributionState } from "./damage.js";

export enum MatchPhase {
  INITIALIZING = "INITIALIZING",
  DEPLOYMENT = "DEPLOYMENT",
  ACTIVE = "ACTIVE",
  ESCALATION = "ESCALATION",
  FINISHED = "FINISHED",
}

export interface MatchRulesConfiguration {
  readonly tickRate: number;
  readonly deploymentDurationTicks: number;
  readonly aiDecisionIntervalTicks: number;
  readonly escalationAfterActiveTicks: number;
  readonly hardTimeoutAfterActiveTicks: number;
}

export interface MatchConfiguration {
  readonly seedHex64: string;
  readonly versions: VersionIdentities;
  readonly rules: MatchRulesConfiguration;
  readonly combatants: readonly CombatantConfiguration[];
  readonly arena: ArenaDefinition;
  readonly arenaConfigurationHashSha256: string;
  readonly contentHashSha256: string;
  readonly rulesConfigurationHashSha256: string;
}

export interface MatchState {
  readonly id: MatchId;
  readonly configuration: MatchConfiguration;
  tick: number;
  phase: MatchPhase;
  phaseEnteredTick: number;
  activeStartTick?: number;
  escalationStartTick?: number;
  finishedTick?: number;
  eventSequence: number;
  readonly combatants: CombatantState[];
  readonly attacks: AttackState[];
  readonly projectiles: ProjectileState[];
  readonly damageContributions: DamageContributionState[];
  readonly events: GameEvent<unknown>[];
  readonly telemetry: MatchTelemetryFoundation;
  rngState: readonly [number, number, number, number];
  rngDrawCount: number;
}

export interface MatchSnapshot {
  readonly id: MatchId;
  readonly tick: number;
  readonly phase: MatchPhase;
  readonly phaseEnteredTick: number;
  readonly activeStartTick?: number;
  readonly escalationStartTick?: number;
  readonly finishedTick?: number;
  readonly eventSequence: number;
  readonly combatants: readonly CombatantState[];
  readonly attacks: readonly AttackState[];
  readonly projectiles: readonly ProjectileState[];
  readonly damageContributions: readonly DamageContributionState[];
  readonly rngState: readonly [number, number, number, number];
  readonly rngDrawCount: number;
}

export interface MatchStepInput {
  readonly firingRequests?: readonly ScriptedFiringRequest[];
  readonly fireControlMode?: "SCRIPTED" | "BALANCED_AUTONOMOUS" | "NONE";
}
