import type { ArenaDefinition } from "../domain/arena.js";
import { canonicalSha256 } from "../core/hashes.js";
import { normalizeArenaDefinition } from "./normalization.js";

export function hashArenaDefinition(arena: ArenaDefinition): string {
  return canonicalSha256(normalizeArenaDefinition(arena));
}
