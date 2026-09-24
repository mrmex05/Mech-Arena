import { normalizeSeedHex64 } from "../core/prng.js";
export const SEED_SERIES_VERSION = "uint64-consecutive-v1" as const;
const MASK_64 = (1n << 64n) - 1n;
export function generateSeedSeries(startSeedHex64: string, count: number): readonly string[] {
  const start = BigInt(`0x${normalizeSeedHex64(startSeedHex64)}`);
  if (!Number.isInteger(count) || count < 0) throw new Error("Seed count must be a non-negative integer");
  return Object.freeze(Array.from({ length: count }, (_, index) => ((start + BigInt(index)) & MASK_64).toString(16).padStart(16, "0")));
}
