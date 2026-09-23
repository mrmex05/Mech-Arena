import type { AuthoritativeMovementConfiguration } from "../content/movement.js";
import type { SecondsBasedRulesConfiguration } from "../content/rules.js";
import type { MatchRulesConfiguration } from "../domain/match.js";
import type { AccuracyRulesConfiguration } from "../domain/combat-rules.js";
import type { HeatRulesConfiguration } from "../domain/heat.js";
import { canonicalSha256 } from "./hashes.js";

export function normalizeAuthoritativeMovementConfiguration(
  input: AuthoritativeMovementConfiguration,
): AuthoritativeMovementConfiguration {
  return {
    speedUnitsPerRelativePoint: input.speedUnitsPerRelativePoint,
    turnRadiansPerSecondPerRelativePoint: input.turnRadiansPerSecondPerRelativePoint,
    waypointTolerance: input.waypointTolerance,
    arrivalTolerance: input.arrivalTolerance,
    headingMoveThresholdRadians: input.headingMoveThresholdRadians,
    blockedProgressEpsilon: input.blockedProgressEpsilon,
    blockedReplanTicks: input.blockedReplanTicks,
    failedRetryTicks: input.failedRetryTicks,
    waypointMargin: input.waypointMargin,
    localAvoidanceClearance: input.localAvoidanceClearance,
    separationClearance: input.separationClearance,
    separationIterations: input.separationIterations,
  };
}

export function normalizeAccuracyRulesConfiguration(
  input: AccuracyRulesConfiguration,
): AccuracyRulesConfiguration {
  return {
    targetMovementPenalty: input.targetMovementPenalty.map(({ input: speed, output }) => ({ input: speed, output })),
    shooterMovementPenalty: input.shooterMovementPenalty.map(({ input: speed, output }) => ({ input: speed, output })),
    pilotModifier: input.pilotModifier,
    maximumAccuracy: input.maximumAccuracy,
    minimumFiringChance: input.minimumFiringChance,
  };
}

export function normalizeHeatRulesConfiguration(
  input: HeatRulesConfiguration,
): HeatRulesConfiguration {
  return {
    thresholds: {
      hotEnterFraction: input.thresholds.hotEnterFraction,
      hotExitFraction: input.thresholds.hotExitFraction,
      criticalEnterFraction: input.thresholds.criticalEnterFraction,
      criticalExitFraction: input.thresholds.criticalExitFraction,
    },
    environmental: {
      baseHeatPerSecond: input.environmental.baseHeatPerSecond,
      linearRampHeatPerSecondPerSecond: input.environmental.linearRampHeatPerSecondPerSecond,
    },
  };
}

export function rulesConfigurationIdentity(
  seconds: SecondsBasedRulesConfiguration,
  ticks: MatchRulesConfiguration,
  movement: AuthoritativeMovementConfiguration,
  accuracy: AccuracyRulesConfiguration,
  heat: HeatRulesConfiguration,
): Readonly<Record<string, unknown>> {
  return {
    seconds: structuredClone(seconds),
    ticks: structuredClone(ticks),
    movement: normalizeAuthoritativeMovementConfiguration(movement),
    accuracy: normalizeAccuracyRulesConfiguration(accuracy),
    heat: normalizeHeatRulesConfiguration(heat),
  };
}

export function hashRulesConfiguration(
  seconds: SecondsBasedRulesConfiguration,
  ticks: MatchRulesConfiguration,
  movement: AuthoritativeMovementConfiguration,
  accuracy: AccuracyRulesConfiguration,
  heat: HeatRulesConfiguration,
): string {
  return canonicalSha256(rulesConfigurationIdentity(seconds, ticks, movement, accuracy, heat));
}
