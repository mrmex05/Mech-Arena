import type { CombatantId, MatchId, SpawnId } from "./ids.js";
import type { Vector2 } from "./vector.js";
import type { ArmorFacing } from "./armor.js";

export type OutlierCategory = "ZERO_DAMAGE" | "NEVER_ACQUIRED_TARGET" | "EXCESSIVE_STATIONARY_TIME" | "EXTREME_DOGPILE" | "ACCURACY_ANOMALY" | "PATHFINDING_FAILURE" | "UNDER_30_SECOND_MATCH" | "OVER_120_SECOND_MATCH" | "HARD_TIMEOUT";
export interface OutlierFlag { readonly category: OutlierCategory; readonly combatantId?: CombatantId; readonly measuredValue: number; readonly threshold?: number; readonly context: string; }

export interface CombatantTelemetryFoundation {
  readonly combatantId: CombatantId;
  readonly spawnId: SpawnId;
  activationTick?: number;
  destructionTick?: number;
  simultaneousEliminationGroupId?: string;
  placement?: number;
  kos: number;
  readonly buildId: string; readonly chassisId: string;
  volleys: number; shots: number; hits: number; misses: number; missileLaunches: number; missileHits: number; missileMisses: number;
  potentialDamage: number; damageDealt: number; armorDamageDealt: number; structureDamageDealt: number; damageTaken: number; heatGenerated: number;
  heatIntegral: number; heatSamples: number; maximumHeat: number; heatStateTicks: Record<"NORMAL" | "HOT" | "CRITICAL", number>;
  heatWithheld: number; holdReasons: Record<string, number>; distanceTraveled: number; speedIntegral: number; movementSamples: number;
  stationaryTicks: number; nearMaximumSpeedTicks: number; targetDistanceIntegral: number; targetDistanceSamples: number;
  belowEnvelopeTicks: number; withinEnvelopeTicks: number; aboveEnvelopeTicks: number;
  targetAcquisitions: number; targetSelections: number; targetSwitches: number; targetLosses: number; targetLossReasons: Record<string, number>;
  commitmentTicksTotal: number; commitmentsCompleted: number; threatOverrides: number;
  movementIntentChanges: number; pathRequests: number; blockedTicks: number; longestBlockedInterval: number; replans: number; pathFailures: number; recoveryAttempts: number;
  dogpileTicks: { zero: number; one: number; two: number; threePlus: number }; sampleTicks: number; noTargetTicks: number; noTargetFinalOpponentTicks: number; noTargetMultiEnemyTicks: number;
  searchEpisodes: number; finalOpponentSearchEpisodes: number; multiEnemySearchEpisodes: number; searchTicks: number;
  searchObjectivesSelected: number; searchObjectivesReached: number; searchPathFailures: number;
  searchReacquisitions: number; searchReacquisitionTicksTotal: number;
  searchReacquisitionDurations: number[];
  incomingHitsByFacing: Record<ArmorFacing, number>;
  outgoingHitsByFacing: Record<ArmorFacing, number>;
  armorDamageByFacing: Record<ArmorFacing, number>;
  structureDamageByFacing: Record<ArmorFacing, number>;
  depletedArmorHitsByFacing: Record<ArmorFacing, number>;
  rearArmorDepletions: number;
  lethalFacing?: ArmorFacing;
  previousPosition?: Vector2; currentBlockedInterval: number; lastCommitmentStartTick?: number;
  lastNavigationDiagnostics?: { blockedTicks: number; replans: number; pathFailures: number; recoveryAttempts: number };
}

export interface MatchTelemetryFoundation {
  readonly schemaVersion: "telemetry-v4";
  readonly matchId: MatchId;
  readonly seed: string;
  startedTick: number;
  finishedTick?: number;
  escalationTriggered: boolean;
  hardTimeout: boolean;
  winnerId?: CombatantId;
  finishReason?: "COMBAT_VICTORY" | "ZERO_SURVIVOR" | "HARD_TIMEOUT";
  eventCursor: number;
  outliers: OutlierFlag[];
  readonly combatants: CombatantTelemetryFoundation[];
}

export interface FinalCombatantTelemetry extends Omit<CombatantTelemetryFoundation, "previousPosition" | "currentBlockedInterval" | "lastCommitmentStartTick" | "lastNavigationDiagnostics"> {
  readonly survivalTicks: number; readonly survivalSeconds: number; readonly accuracy: number; readonly averageHeat: number;
  readonly averageSpeed: number; readonly stationaryPercent: number; readonly nearMaximumSpeedPercent: number;
  readonly averageTargetDistance?: number; readonly averageCommitmentTicks?: number;
  readonly averageSearchReacquisitionTicks?: number; readonly unresolvedSearchAtFinish: boolean;
}
export interface FinalMatchTelemetry { readonly schemaVersion: "telemetry-v4"; readonly matchId: MatchId; readonly seed: string;
  readonly durationTicks: number; readonly durationSeconds: number; readonly escalationTriggered: boolean; readonly hardTimeout: boolean;
  readonly finishReason?: string; readonly winnerId?: CombatantId; readonly combatants: readonly FinalCombatantTelemetry[]; readonly outliers: readonly OutlierFlag[]; }
