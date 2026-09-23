import type { AuthoritativeMovementConfiguration } from "../content/movement.js";
import type { SecondsBasedRulesConfiguration } from "../content/rules.js";
import type { MatchRulesConfiguration } from "../domain/match.js";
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

export function rulesConfigurationIdentity(
  seconds: SecondsBasedRulesConfiguration,
  ticks: MatchRulesConfiguration,
  movement: AuthoritativeMovementConfiguration,
): Readonly<Record<string, unknown>> {
  return {
    seconds: structuredClone(seconds),
    ticks: structuredClone(ticks),
    movement: normalizeAuthoritativeMovementConfiguration(movement),
  };
}

export function hashRulesConfiguration(
  seconds: SecondsBasedRulesConfiguration,
  ticks: MatchRulesConfiguration,
  movement: AuthoritativeMovementConfiguration,
): string {
  return canonicalSha256(rulesConfigurationIdentity(seconds, ticks, movement));
}
