import type { GameEvent, GameEventType } from "../domain/event.js";
import type { MatchState } from "../domain/match.js";

function deepFreeze<T>(value: T, visited = new Set<object>()): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (visited.has(value)) {
    return value;
  }
  visited.add(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    deepFreeze(child, visited);
  }
  return Object.freeze(value);
}

export function emitEvent<TPayload>(
  match: MatchState,
  type: GameEventType,
  payload: TPayload,
): GameEvent<TPayload> {
  const copiedPayload = deepFreeze(structuredClone(payload));
  const event: GameEvent<TPayload> = deepFreeze({
    schemaVersion: match.configuration.versions.eventSchemaVersion,
    matchId: match.id,
    tick: match.tick,
    sequence: match.eventSequence,
    type,
    payload: copiedPayload,
  });
  match.eventSequence += 1;
  match.events.push(event as GameEvent<unknown>);
  return event;
}
