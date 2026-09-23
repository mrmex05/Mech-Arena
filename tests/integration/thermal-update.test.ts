import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { stepMatch } from "../../src/core/step-match.js";
import { MatchPhase } from "../../src/domain/match.js";

test("authoritative thermal phase cools active combatants and emits state changes", () => {
  const match = initializeMatch(createStandardMatchConfiguration("0123456789abcdef"));
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match);
  const combatant = match.combatants[0]!;
  combatant.heat.current = combatant.heat.capacity * 0.61;
  combatant.heat.state = "NORMAL";
  const draws = match.rngDrawCount;
  stepMatch(match);
  assert.equal(combatant.heat.current, combatant.heat.capacity * 0.61 - 10 / 60);
  assert.equal(combatant.heat.state, "HOT");
  const event = match.events.at(-1)!;
  assert.equal(event.type, "HEAT_STATE_CHANGED");
  assert.equal(match.rngDrawCount, draws);
});

test("zero configured environmental heat leaves zero-heat escalation fixtures unchanged", () => {
  const match = initializeMatch(createStandardMatchConfiguration("0123456789abcdef"));
  while (match.phase !== MatchPhase.ESCALATION) stepMatch(match);
  const draws = match.rngDrawCount;
  stepMatch(match);
  assert.ok(match.combatants.every((combatant) => combatant.heat.current === 0));
  assert.equal(match.rngDrawCount, draws);
});
