import type { AccuracyRulesConfiguration, CurvePoint } from "../domain/combat-rules.js";
import type { RangeProfile } from "../domain/weapon.js";
import { evaluatePiecewiseLinear, validatePiecewisePoints } from "./piecewise-linear.js";
import { rangeEffectiveness } from "./range.js";

export interface AccuracyCalculation {
  readonly baseAccuracy: number;
  readonly rangeEffectiveness: number;
  readonly rangedBase: number;
  readonly targetMovementPenalty: number;
  readonly shooterMovementPenalty: number;
  readonly pilotModifier: number;
  readonly rawChance: number;
  readonly finalChance: number;
}

export function validateAccuracyRules(rules: AccuracyRulesConfiguration): void {
  validatePiecewisePoints(rules.targetMovementPenalty, 0, 1, "Target movement penalty");
  validatePiecewisePoints(rules.shooterMovementPenalty, 0, 1, "Shooter movement penalty");
  for (const [name, value] of [["pilotModifier", rules.pilotModifier], ["maximumAccuracy", rules.maximumAccuracy], ["minimumFiringChance", rules.minimumFiringChance]] as const) {
    if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
  }
  if (rules.maximumAccuracy < 0 || rules.maximumAccuracy > 1) throw new Error("maximumAccuracy must be within [0, 1]");
  if (rules.minimumFiringChance < 0 || rules.minimumFiringChance > 1) throw new Error("minimumFiringChance must be within [0, 1]");
}

export function movementPenalty(curve: readonly CurvePoint[], speed: number): number {
  validatePiecewisePoints(curve, 0, 1, "Movement penalty");
  return evaluatePiecewiseLinear(curve, speed);
}

export function calculateAccuracy(input: {
  readonly weaponBaseAccuracy: number;
  readonly rangeProfile: RangeProfile;
  readonly distance: number;
  readonly targetSpeed: number;
  readonly shooterSpeed: number;
  readonly rules: AccuracyRulesConfiguration;
}): AccuracyCalculation {
  validateAccuracyRules(input.rules);
  if (!Number.isFinite(input.weaponBaseAccuracy) || input.weaponBaseAccuracy < 0 || input.weaponBaseAccuracy > 1) {
    throw new Error("Weapon base accuracy must be finite and within [0, 1]");
  }
  const effectiveness = rangeEffectiveness(input.rangeProfile, input.distance);
  const targetPenalty = movementPenalty(input.rules.targetMovementPenalty, input.targetSpeed);
  const shooterPenalty = movementPenalty(input.rules.shooterMovementPenalty, input.shooterSpeed);
  const rangedBase = input.weaponBaseAccuracy * effectiveness;
  const rawChance = rangedBase - targetPenalty - shooterPenalty + input.rules.pilotModifier;
  return Object.freeze({
    baseAccuracy: input.weaponBaseAccuracy,
    rangeEffectiveness: effectiveness,
    rangedBase,
    targetMovementPenalty: targetPenalty,
    shooterMovementPenalty: shooterPenalty,
    pilotModifier: input.rules.pilotModifier,
    rawChance,
    finalChance: Math.min(input.rules.maximumAccuracy, Math.max(0, rawChance)),
  });
}

export function meetsMinimumFiringChance(finalChance: number, minimumFiringChance: number): boolean {
  if (!Number.isFinite(finalChance) || finalChance < 0 || finalChance > 1) throw new Error("Final chance must be within [0, 1]");
  if (!Number.isFinite(minimumFiringChance) || minimumFiringChance < 0 || minimumFiringChance > 1) throw new Error("Minimum firing chance must be within [0, 1]");
  return finalChance >= minimumFiringChance;
}
