import type { GameEvent } from "../domain/event.js";
import { canonicalJson, canonicalUtf8 } from "../core/canonical-json.js";
import { sha256Hex } from "../core/hashes.js";

export function serializeEvent(event: GameEvent<unknown>): string {
  return canonicalJson(event);
}

export function serializeEventStream(events: readonly GameEvent<unknown>[]): Buffer {
  const lines = events.map(serializeEvent);
  return Buffer.from(lines.length === 0 ? "" : `${lines.join("\n")}\n`, "utf8");
}

export function hashEventStream(events: readonly GameEvent<unknown>[]): string {
  return sha256Hex(serializeEventStream(events));
}

export function eventCanonicalBytes(event: GameEvent<unknown>): Buffer {
  return canonicalUtf8(event);
}
