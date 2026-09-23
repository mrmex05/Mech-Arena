import type {
  CombatantHeatState,
  EnvironmentalHeatConfiguration,
  HeatState,
  HeatThresholdConfiguration,
  ThermalFireEvaluation,
  ThermalTickResult,
} from "../domain/heat.js";

function finiteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) throw new Error(`${label} must be finite and non-negative`);
}

export function validateHeatThresholds(config: HeatThresholdConfiguration): void {
  const values = [config.hotExitFraction, config.hotEnterFraction, config.criticalExitFraction, config.criticalEnterFraction];
  if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new Error("Heat thresholds must be finite and within [0, 1]");
  }
  if (!(config.hotExitFraction < config.hotEnterFraction && config.hotEnterFraction < config.criticalExitFraction && config.criticalExitFraction < config.criticalEnterFraction)) {
    throw new Error("Heat thresholds must preserve hysteresis ordering");
  }
}

export function validateHeatState(heat: CombatantHeatState): void {
  finiteNonNegative(heat.current, "Current heat");
  if (!Number.isFinite(heat.capacity) || heat.capacity <= 0) throw new Error("Heat capacity must be finite and positive");
  finiteNonNegative(heat.coolingPerSecond, "Cooling rate");
}

export function coolHeat(currentHeat: number, coolingPerSecond: number, tickRate: number, ticks = 1): number {
  finiteNonNegative(currentHeat, "Current heat");
  finiteNonNegative(coolingPerSecond, "Cooling rate");
  if (!Number.isFinite(tickRate) || tickRate <= 0) throw new Error("Tick rate must be finite and positive");
  if (!Number.isInteger(ticks) || ticks < 0) throw new Error("Ticks must be a non-negative integer");
  return Math.max(0, currentHeat - (coolingPerSecond * ticks) / tickRate);
}

export function determineHeatState(
  currentHeat: number,
  capacity: number,
  previousState: HeatState,
  thresholds: HeatThresholdConfiguration,
): HeatState {
  finiteNonNegative(currentHeat, "Current heat");
  if (!Number.isFinite(capacity) || capacity <= 0) throw new Error("Heat capacity must be finite and positive");
  validateHeatThresholds(thresholds);
  const fraction = currentHeat / capacity;
  if (previousState === "NORMAL") {
    if (fraction >= thresholds.criticalEnterFraction) return "CRITICAL";
    return fraction >= thresholds.hotEnterFraction ? "HOT" : "NORMAL";
  }
  if (previousState === "HOT") {
    if (fraction >= thresholds.criticalEnterFraction) return "CRITICAL";
    return fraction < thresholds.hotExitFraction ? "NORMAL" : "HOT";
  }
  return fraction < thresholds.criticalExitFraction ? "HOT" : "CRITICAL";
}

export function projectedHeat(currentHeat: number, generatedHeat: readonly number[]): number {
  finiteNonNegative(currentHeat, "Current heat");
  return generatedHeat.reduce((total, value) => {
    finiteNonNegative(value, "Generated heat");
    return total + value;
  }, currentHeat);
}

export function evaluateThermalFire(input: {
  readonly state: HeatState;
  readonly currentHeat: number;
  readonly capacity: number;
  readonly generatedHeat: readonly number[];
  readonly thresholds: HeatThresholdConfiguration;
}): ThermalFireEvaluation {
  if (!Number.isFinite(input.capacity) || input.capacity <= 0) throw new Error("Heat capacity must be finite and positive");
  validateHeatThresholds(input.thresholds);
  const generated = projectedHeat(0, input.generatedHeat);
  const projected = projectedHeat(input.currentHeat, input.generatedHeat);
  if (input.state === "CRITICAL") {
    if (generated > 0) {
      return Object.freeze({ allowed: false, reason: "CRITICAL_HEAT_GENERATION_WITHHELD", projectedHeat: projected });
    }
    return Object.freeze({ allowed: true, reason: "THERMALLY_ALLOWED", projectedHeat: projected });
  }
  if (input.state === "HOT" && projected >= input.capacity * input.thresholds.criticalEnterFraction) {
    return Object.freeze({ allowed: false, reason: "WOULD_ENTER_CRITICAL", projectedHeat: projected });
  }
  if (projected > input.capacity) {
    return Object.freeze({ allowed: false, reason: "WOULD_EXCEED_CAPACITY", projectedHeat: projected });
  }
  return Object.freeze({ allowed: true, reason: "THERMALLY_ALLOWED", projectedHeat: projected });
}

export function environmentalHeatPerTick(
  config: EnvironmentalHeatConfiguration,
  ticksSinceEscalation: number,
  tickRate: number,
): number {
  finiteNonNegative(config.baseHeatPerSecond, "Environmental base heat rate");
  finiteNonNegative(config.linearRampHeatPerSecondPerSecond, "Environmental heat ramp");
  if (!Number.isInteger(ticksSinceEscalation) || ticksSinceEscalation < 0) throw new Error("Escalation ticks must be a non-negative integer");
  if (!Number.isFinite(tickRate) || tickRate <= 0) throw new Error("Tick rate must be finite and positive");
  const elapsedSeconds = ticksSinceEscalation / tickRate;
  return (config.baseHeatPerSecond + config.linearRampHeatPerSecondPerSecond * elapsedSeconds) / tickRate;
}

export function applyThermalTick(input: {
  readonly heat: CombatantHeatState;
  readonly thresholds: HeatThresholdConfiguration;
  readonly environmentalHeat: number;
  readonly tickRate: number;
}): ThermalTickResult {
  validateHeatState(input.heat);
  validateHeatThresholds(input.thresholds);
  finiteNonNegative(input.environmentalHeat, "Environmental heat");
  if (!Number.isFinite(input.tickRate) || input.tickRate <= 0) throw new Error("Tick rate must be finite and positive");
  const coolingRequested = input.heat.coolingPerSecond / input.tickRate;
  const nextHeat = Math.max(0, input.heat.current + input.environmentalHeat - coolingRequested);
  const nextState = determineHeatState(nextHeat, input.heat.capacity, input.heat.state, input.thresholds);
  return Object.freeze({
    previousHeat: input.heat.current,
    nextHeat,
    previousState: input.heat.state,
    nextState,
    coolingRequested,
    coolingRemoved: input.heat.current + input.environmentalHeat - nextHeat,
    environmentalHeatAdded: input.environmentalHeat,
  });
}
