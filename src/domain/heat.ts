export type HeatState = "NORMAL" | "HOT" | "CRITICAL";

export interface CombatantHeatState {
  current: number;
  readonly capacity: number;
  readonly coolingPerSecond: number;
  state: HeatState;
}
