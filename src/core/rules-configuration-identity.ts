import type { AuthoritativeMovementConfiguration } from "../content/movement.js";
import type { SecondsBasedRulesConfiguration } from "../content/rules.js";
import type { MatchRulesConfiguration } from "../domain/match.js";
import type { AccuracyRulesConfiguration } from "../domain/combat-rules.js";
import type { DirectionalArmorRulesConfiguration } from "../domain/combat-rules.js";
import { DIRECTIONAL_ARMOR_RULES } from "../content/combat-rules.js";
import type { HeatRulesConfiguration } from "../domain/heat.js";
import { canonicalSha256 } from "./hashes.js";
import type { BalancedAiConfiguration } from "../content/balanced-ai.js";

export function normalizeBalancedAiConfiguration(input: BalancedAiConfiguration): BalancedAiConfiguration {
  return {
    decisionIntervalSeconds: input.decisionIntervalSeconds,
    targetMemorySeconds: input.targetMemorySeconds,
    accessibilityWeight: input.accessibilityWeight,
    loadoutUtilityWeight: input.loadoutUtilityWeight,
    travelEfficiencyWeight: input.travelEfficiencyWeight,
    scoreTieEpsilon: input.scoreTieEpsilon,
    commitmentSeconds: input.commitmentSeconds,
    targetSwitchMargin: input.targetSwitchMargin,
    incomingThreatBonus: input.incomingThreatBonus,
    threatDistance: input.threatDistance,
    threatUrgencyMargin: input.threatUrgencyMargin,
    threatCooldownSeconds: input.threatCooldownSeconds,
    recentAttackEvidenceSeconds: input.recentAttackEvidenceSeconds,
    preferredEnvelopeUtilityFraction: input.preferredEnvelopeUtilityFraction,
    envelopeSampleStepWorldUnits: input.envelopeSampleStepWorldUnits,
    positioningAngularOffsetsRadians: [...input.positioningAngularOffsetsRadians],
    objectiveChangeToleranceWorldUnits: input.objectiveChangeToleranceWorldUnits,
    hotMinimumFiringChance: input.hotMinimumFiringChance,
    hotMaximumFiringChance: input.hotMaximumFiringChance,
    searchPointPolicyVersion: input.searchPointPolicyVersion,
    tacticalCommitmentSeconds: input.tacticalCommitmentSeconds,
    tacticalStaleSeconds: input.tacticalStaleSeconds,
    tacticalTargetDisplacementWorldUnits: input.tacticalTargetDisplacementWorldUnits,
    tacticalTargetFacingChangeRadians: input.tacticalTargetFacingChangeRadians,
    tacticalNoProgressTicks: input.tacticalNoProgressTicks,
    angularCandidateOffsetsRadians: [...input.angularCandidateOffsetsRadians],
    angularAdvantageWeight: input.angularAdvantageWeight,
    angularLosWeight: input.angularLosWeight,
    angularPathEfficiencyWeight: input.angularPathEfficiencyWeight,
    facingPreservationArmorDeficitFraction: input.facingPreservationArmorDeficitFraction,
  };
}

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
  balancedAi: BalancedAiConfiguration,
  directionalArmor: DirectionalArmorRulesConfiguration = DIRECTIONAL_ARMOR_RULES,
): Readonly<Record<string, unknown>> {
  return {
    seconds: structuredClone(seconds),
    ticks: structuredClone(ticks),
    movement: normalizeAuthoritativeMovementConfiguration(movement),
    accuracy: normalizeAccuracyRulesConfiguration(accuracy),
    heat: normalizeHeatRulesConfiguration(heat),
    balancedAi: normalizeBalancedAiConfiguration(balancedAi),
    directionalArmor: { distribution: { ...directionalArmor.distribution } },
  };
}

export function hashRulesConfiguration(
  seconds: SecondsBasedRulesConfiguration,
  ticks: MatchRulesConfiguration,
  movement: AuthoritativeMovementConfiguration,
  accuracy: AccuracyRulesConfiguration,
  heat: HeatRulesConfiguration,
  balancedAi: BalancedAiConfiguration,
  directionalArmor: DirectionalArmorRulesConfiguration = DIRECTIONAL_ARMOR_RULES,
): string {
  return canonicalSha256(rulesConfigurationIdentity(seconds, ticks, movement, accuracy, heat, balancedAi, directionalArmor));
}
