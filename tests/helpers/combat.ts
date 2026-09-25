import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { stepMatch } from "../../src/core/step-match.js";
import type { CombatantState } from "../../src/domain/combatant.js";
import { totalArmor } from "../../src/combat/directional-armor.js";
import type { WeaponGroupId } from "../../src/domain/ids.js";
import { MatchPhase, type MatchState } from "../../src/domain/match.js";

export function activeMatch(seed = "0123456789abcdef"): MatchState {
  const match = initializeMatch(createStandardMatchConfiguration(seed));
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match);
  for (const combatant of match.combatants) {
    combatant.velocity = { x: 0, y: 0 };
    delete combatant.navigation;
  }
  return match;
}

export function placePair(attacker: CombatantState, target: CombatantState, distance = 15): void {
  attacker.position = { x: -40, y: -40 };
  target.position = { x: -40 + distance, y: -40 };
  attacker.velocity = { x: 0, y: 0 };
  target.velocity = { x: 0, y: 0 };
}

export function groupId(combatant: CombatantState, suffix: string): WeaponGroupId {
  const group = combatant.weaponGroups.find((item) => item.id.endsWith(`:${suffix}`));
  if (group === undefined) throw new Error(`Missing group ${suffix}`);
  return group.id;
}

export function suspendTargeting(match: MatchState): void {
  for (const combatant of match.combatants) combatant.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
}

export function setArmor(combatant: CombatantState, total: number, facing: "FRONT" | "RIGHT" | "REAR" | "LEFT" = "FRONT"): void {
  combatant.armorSections = { FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 };
  combatant.armorSections[facing] = total;
}

export function armorTotal(combatant: CombatantState): number { return totalArmor(combatant.armorSections); }
