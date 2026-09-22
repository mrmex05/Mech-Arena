import type { ArenaDefinition } from "../domain/arena.js";
import { stableSortById } from "../core/ordering.js";

export function normalizeArenaDefinition(arena: ArenaDefinition): ArenaDefinition {
  return {
    ...structuredClone(arena),
    obstacles: stableSortById(arena.obstacles),
    spawns: stableSortById(arena.spawns),
  };
}
