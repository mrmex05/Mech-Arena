export interface BalancedAiConfiguration {
  readonly decisionIntervalSeconds: number;
  readonly targetMemorySeconds: number;
  readonly accessibilityWeight: number;
  readonly loadoutUtilityWeight: number;
  readonly travelEfficiencyWeight: number;
  readonly scoreTieEpsilon: number;
  readonly commitmentSeconds: number;
  readonly targetSwitchMargin: number;
  readonly incomingThreatBonus: number;
  readonly threatDistance: number;
  readonly threatUrgencyMargin: number;
  readonly threatCooldownSeconds: number;
  readonly recentAttackEvidenceSeconds: number;
  readonly preferredEnvelopeUtilityFraction: number;
  readonly envelopeSampleStepWorldUnits: number;
  readonly positioningAngularOffsetsRadians: readonly number[];
  readonly objectiveChangeToleranceWorldUnits: number;
  readonly hotMinimumFiringChance: number;
  readonly hotMaximumFiringChance: number;
  readonly searchPointPolicyVersion: "arena-spawns-v1";
}

export const BALANCED_AI_CONFIG: BalancedAiConfiguration = Object.freeze({
  decisionIntervalSeconds: 0.25,
  targetMemorySeconds: 2,
  accessibilityWeight: 0.45,
  loadoutUtilityWeight: 0.35,
  travelEfficiencyWeight: 0.2,
  scoreTieEpsilon: 1e-9,
  commitmentSeconds: 2,
  targetSwitchMargin: 0.25,
  incomingThreatBonus: 0.35,
  threatDistance: 20,
  threatUrgencyMargin: 0.35,
  threatCooldownSeconds: 1,
  recentAttackEvidenceSeconds: 1,
  preferredEnvelopeUtilityFraction: 0.8,
  envelopeSampleStepWorldUnits: 1,
  positioningAngularOffsetsRadians: Object.freeze([0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI]),
  objectiveChangeToleranceWorldUnits: 1,
  hotMinimumFiringChance: 0.35,
  hotMaximumFiringChance: 0.55,
  searchPointPolicyVersion: "arena-spawns-v1",
});
