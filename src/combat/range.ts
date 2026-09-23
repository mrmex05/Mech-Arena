import type { RangeProfile } from "../domain/weapon.js";
import { evaluatePiecewiseLinear, validatePiecewisePoints } from "./piecewise-linear.js";

export function validateRangeProfile(profile: RangeProfile): void {
  if (profile.distanceScale !== "world-units-v01") throw new Error("Unsupported range distance scale");
  validatePiecewisePoints(
    profile.points.map(({ distance, effectiveness }) => ({ input: distance, output: effectiveness })),
    0,
    1,
    "Range profile",
  );
  if (profile.hardMaximum !== undefined) {
    if (!Number.isFinite(profile.hardMaximum) || profile.hardMaximum < 0) {
      throw new Error("Range hard maximum must be finite and non-negative");
    }
    const lastDistance = profile.points[profile.points.length - 1]!.distance;
    if (profile.hardMaximum < lastDistance) {
      throw new Error("Range hard maximum cannot precede the final profile point");
    }
  }
}

export function rangeEffectiveness(profile: RangeProfile, distance: number): number {
  if (!Number.isFinite(distance) || distance < 0) throw new Error("Distance must be finite and non-negative");
  validateRangeProfile(profile);
  if (profile.hardMaximum !== undefined && distance > profile.hardMaximum) return 0;
  return evaluatePiecewiseLinear(
    profile.points.map((point) => ({ input: point.distance, output: point.effectiveness })),
    distance,
  );
}
