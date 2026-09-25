export const ARMOR_FACINGS = ["FRONT", "RIGHT", "REAR", "LEFT"] as const;

export type ArmorFacing = (typeof ARMOR_FACINGS)[number];

export interface DirectionalArmor {
  FRONT: number;
  RIGHT: number;
  REAR: number;
  LEFT: number;
}

export interface DirectionalArmorDistribution {
  readonly FRONT: number;
  readonly RIGHT: number;
  readonly REAR: number;
  readonly LEFT: number;
}
