export type HeatState = "NORMAL" | "HOT" | "CRITICAL";

export interface CombatantHeatState {
  current: number;
  readonly capacity: number;
  readonly coolingPerSecond: number;
  state: HeatState;
}

export interface HeatThresholdConfiguration {
  readonly hotEnterFraction: number;
  readonly hotExitFraction: number;
  readonly criticalEnterFraction: number;
  readonly criticalExitFraction: number;
}

export interface EnvironmentalHeatConfiguration {
  readonly baseHeatPerSecond: number;
  readonly linearRampHeatPerSecondPerSecond: number;
}

export interface HeatRulesConfiguration {
  readonly thresholds: HeatThresholdConfiguration;
  readonly environmental: EnvironmentalHeatConfiguration;
}

export interface ThermalTickResult {
  readonly previousHeat: number;
  readonly nextHeat: number;
  readonly previousState: HeatState;
  readonly nextState: HeatState;
  readonly coolingRequested: number;
  readonly coolingRemoved: number;
  readonly environmentalHeatAdded: number;
}

export interface ThermalFireEvaluation {
  readonly allowed: boolean;
  readonly reason:
    | "THERMALLY_ALLOWED"
    | "WOULD_EXCEED_CAPACITY"
    | "WOULD_ENTER_CRITICAL"
    | "CRITICAL_HEAT_GENERATION_WITHHELD";
  readonly projectedHeat: number;
}
