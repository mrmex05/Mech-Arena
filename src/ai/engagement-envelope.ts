import { BALANCED_AI_CONFIG, type BalancedAiConfiguration } from "../content/balanced-ai.js";
import type { CombatantState } from "../domain/combatant.js";
import type { EngagementEnvelope } from "../domain/ai-state.js";
import type { WeaponDefinition } from "../domain/weapon.js";
import { rangeEffectiveness } from "../combat/range.js";

function weapons(combatant: CombatantState): WeaponDefinition[] {
  return combatant.configuration.equipment.filter((item) => item.definition.kind === "weapon")
    .map((item) => item.definition as WeaponDefinition);
}

export function combinedExpectedDps(combatant: CombatantState, distance: number): number {
  return weapons(combatant).reduce((sum, weapon) => sum +
    (weapon.damage / weapon.cooldownSeconds) * weapon.baseAccuracy *
    rangeEffectiveness(weapon.rangeProfile, distance), 0);
}

export function calculateEngagementEnvelope(
  combatant: CombatantState,
  config: BalancedAiConfiguration = BALANCED_AI_CONFIG,
): EngagementEnvelope {
  const definitions = weapons(combatant);
  const maximum = Math.max(0, ...definitions.map((weapon) => weapon.rangeProfile.hardMaximum ??
    weapon.rangeProfile.points.at(-1)!.distance));
  const samples: { distance: number; utility: number }[] = [];
  for (let value = 0; value <= maximum; value += config.envelopeSampleStepWorldUnits) {
    samples.push({ distance: value, utility: combinedExpectedDps(combatant, value) });
  }
  if (samples.at(-1)?.distance !== maximum) samples.push({ distance: maximum, utility: combinedExpectedDps(combatant, maximum) });
  let bestIndex = 0;
  for (let index = 1; index < samples.length; index += 1) {
    if (samples[index]!.utility > samples[bestIndex]!.utility) bestIndex = index;
  }
  const peak = samples[bestIndex]!.utility;
  const threshold = peak * config.preferredEnvelopeUtilityFraction;
  let minimumIndex = bestIndex;
  let maximumIndex = bestIndex;
  while (minimumIndex > 0 && samples[minimumIndex - 1]!.utility >= threshold) minimumIndex -= 1;
  while (maximumIndex + 1 < samples.length && samples[maximumIndex + 1]!.utility >= threshold) maximumIndex += 1;
  return Object.freeze({ bestDistance: samples[bestIndex]!.distance, preferredMinimum: samples[minimumIndex]!.distance,
    preferredMaximum: samples[maximumIndex]!.distance, peakUtility: peak });
}
