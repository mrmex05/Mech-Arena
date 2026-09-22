declare const idBrand: unique symbol;

export type BrandedId<TName extends string> = string & {
  readonly [idBrand]: TName;
};

export type MatchId = BrandedId<"MatchId">;
export type ArenaId = BrandedId<"ArenaId">;
export type SpawnId = BrandedId<"SpawnId">;
export type ChassisDefinitionId = BrandedId<"ChassisDefinitionId">;
export type EquipmentDefinitionId = BrandedId<"EquipmentDefinitionId">;
export type EquipmentInstanceId = BrandedId<"EquipmentInstanceId">;
export type WeaponGroupId = BrandedId<"WeaponGroupId">;
export type BuildDefinitionId = BrandedId<"BuildDefinitionId">;
export type CombatantId = BrandedId<"CombatantId">;
export type AttackId = BrandedId<"AttackId">;
export type ProjectileId = BrandedId<"ProjectileId">;

export function asId<TName extends string>(value: string): BrandedId<TName> {
  if (value.length === 0) {
    throw new Error("IDs must not be empty");
  }
  return value as BrandedId<TName>;
}

export function compareIds(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
