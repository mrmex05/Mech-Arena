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
});
