import type { AccuracyRulesConfiguration } from "../domain/combat-rules.js";
import type { HeatRulesConfiguration } from "../domain/heat.js";

export const ACCURACY_RULES: AccuracyRulesConfiguration = Object.freeze({
  targetMovementPenalty: Object.freeze([
    { input: 0, output: 0 },
    { input: 1.875, output: 0.03 },
    { input: 3.75, output: 0.07 },
    { input: 5.625, output: 0.12 },
    { input: 7.5, output: 0.18 },
  ]),
  shooterMovementPenalty: Object.freeze([
    { input: 0, output: 0 },
    { input: 1.875, output: 0.01 },
    { input: 3.75, output: 0.03 },
    { input: 5.625, output: 0.05 },
    { input: 7.5, output: 0.07 },
  ]),
  pilotModifier: 0,
  maximumAccuracy: 0.95,
  minimumFiringChance: 0.3,
});

export const HEAT_RULES: HeatRulesConfiguration = Object.freeze({
  thresholds: Object.freeze({
    hotEnterFraction: 0.6,
    hotExitFraction: 0.55,
    criticalEnterFraction: 0.85,
    criticalExitFraction: 0.75,
  }),
  // The hook is authoritative; both rates remain zero until escalation tuning
  // is approved from telemetry rather than invented in Stage 5A.
  environmental: Object.freeze({
    baseHeatPerSecond: 0,
    linearRampHeatPerSecondPerSecond: 0,
  }),
});
