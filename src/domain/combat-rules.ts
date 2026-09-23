export interface CurvePoint {
  readonly input: number;
  readonly output: number;
}

export interface AccuracyRulesConfiguration {
  readonly targetMovementPenalty: readonly CurvePoint[];
  readonly shooterMovementPenalty: readonly CurvePoint[];
  readonly pilotModifier: number;
  readonly maximumAccuracy: number;
  readonly minimumFiringChance: number;
}
