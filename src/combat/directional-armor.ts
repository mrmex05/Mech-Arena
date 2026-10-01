import { normalizeAngleRadians } from "../arena/geometry.js";
import type { ArmorFacing, DirectionalArmor, DirectionalArmorDistribution } from "../domain/armor.js";
import type { Vector2 } from "../domain/vector.js";

/** Presentation-safe debug geometry matching classifyAttackFacing's half-open sectors. */
export const ARMOR_SECTOR_ARCS = Object.freeze([
  Object.freeze({ facing: "FRONT" as const, start: -Math.PI / 4, end: Math.PI / 4 }),
  Object.freeze({ facing: "LEFT" as const, start: Math.PI / 4, end: 3 * Math.PI / 4 }),
  Object.freeze({ facing: "REAR" as const, start: 3 * Math.PI / 4, end: 5 * Math.PI / 4 }),
  Object.freeze({ facing: "RIGHT" as const, start: 5 * Math.PI / 4, end: 7 * Math.PI / 4 }),
]);

export function distributeArmor(total: number, distribution: DirectionalArmorDistribution): DirectionalArmor {
  if (!Number.isFinite(total) || total < 0) throw new Error("Total armor must be finite and non-negative");
  const values = Object.values(distribution);
  if (values.some((value) => !Number.isFinite(value) || value < 0) || Math.abs(values.reduce((a, b) => a + b, 0) - 1) > 1e-12) {
    throw new Error("Directional armor distribution must contain finite non-negative fractions summing to one");
  }
  return {
    FRONT: total * distribution.FRONT,
    RIGHT: total * distribution.RIGHT,
    REAR: total * distribution.REAR,
    LEFT: total * distribution.LEFT,
  };
}

export function totalArmor(armor: Readonly<DirectionalArmor>): number {
  return armor.FRONT + armor.RIGHT + armor.REAR + armor.LEFT;
}

/**
 * Classifies the bearing from defender to attack origin in defender-local space.
 * Angles are half-open: FRONT [-45,45), LEFT [45,135), REAR [135,180) U
 * [-180,-135), RIGHT [-135,-45). Positive world angles are counter-clockwise,
 * therefore an origin on the defender's geometric left is LEFT.
 */
export function classifyAttackFacing(
  defenderPosition: Readonly<Vector2>,
  defenderFacingRadians: number,
  attackOrigin: Readonly<Vector2>,
  launchTargetPosition?: Readonly<Vector2>,
): ArmorFacing {
  for (const [value, label] of [[defenderPosition.x, "defender x"], [defenderPosition.y, "defender y"], [defenderFacingRadians, "defender facing"], [attackOrigin.x, "origin x"], [attackOrigin.y, "origin y"]] as const) {
    if (!Number.isFinite(value)) throw new Error(`${label} must be finite`);
  }
  let x = attackOrigin.x - defenderPosition.x;
  let y = attackOrigin.y - defenderPosition.y;
  if (x === 0 && y === 0 && launchTargetPosition !== undefined) {
    x = attackOrigin.x - launchTargetPosition.x;
    y = attackOrigin.y - launchTargetPosition.y;
  }
  if (x === 0 && y === 0) throw new Error("Attack approach direction must be non-zero");
  let relative = normalizeAngleRadians(Math.atan2(y, x) - defenderFacingRadians);
  const quarter = Math.PI / 4;
  for (const boundary of [-3 * quarter, -quarter, quarter, 3 * quarter]) {
    if (Math.abs(relative - boundary) <= 1e-12) relative = boundary;
  }
  if (relative >= -quarter && relative < quarter) return "FRONT";
  if (relative >= quarter && relative < 3 * quarter) return "LEFT";
  if (relative >= -3 * quarter && relative < -quarter) return "RIGHT";
  return "REAR";
}
