import type { CombatantId } from "./ids.js";

export interface DamageApplication {
  readonly armorBefore: number;
  readonly armorAfter: number;
  readonly structureBefore: number;
  readonly structureAfter: number;
  readonly incomingDamage: number;
  readonly armorDamage: number;
  readonly structureDamage: number;
  readonly actualDamage: number;
  readonly armorOverflow: number;
  readonly overkill: number;
  readonly destroyed: boolean;
}

export interface DamageContributionState {
  readonly attackerId: CombatantId;
  readonly targetId: CombatantId;
  actualDamage: number;
  armorDamage: number;
  structureDamage: number;
}
