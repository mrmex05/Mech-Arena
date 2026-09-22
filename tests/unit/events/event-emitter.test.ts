import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../../src/content/standard-match.js";
import { initializeMatch } from "../../../src/core/initialize-match.js";
import { emitEvent } from "../../../src/events/event-emitter.js";

test("events copy and deeply freeze payloads", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  const source = { nested: { value: 1 }, values: [1, 2] };
  const event = emitEvent(match, "MOVEMENT_INTENT_CHANGED", source);
  source.nested.value = 9;
  source.values.push(3);

  assert.deepEqual(event.payload, { nested: { value: 1 }, values: [1, 2] });
  assert.ok(Object.isFrozen(event));
  assert.ok(Object.isFrozen(event.payload));
  assert.ok(Object.isFrozen(event.payload.nested));
  assert.throws(() => {
    (event.payload.nested as { value: number }).value = 4;
  });
});
