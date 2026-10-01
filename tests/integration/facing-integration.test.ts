import assert from "node:assert/strict";
import test from "node:test";
import { experimentalMatchConfiguration, facingResultsHash, observeFacingMatch } from "../../src/reporting/facing-integration.js";

test("production-facing certification observer is deterministic and non-interfering", () => {
  const configuration = experimentalMatchConfiguration("00000000c0b00000", ["light-skirmisher", "assault-brawler"]);
  const first = observeFacingMatch(configuration, 2); const second = observeFacingMatch(configuration, 2);
  assert.deepEqual(first, second); assert.equal(facingResultsHash([first]), facingResultsHash([second]));
  assert.equal(first.rngDrawCount, second.rngDrawCount); assert.equal(first.eventHash, second.eventHash); assert.equal(first.finalStateHash, second.finalStateHash);
  assert.ok(first.availableTranslation >= first.actualTranslation - 1e-9);
  assert.ok(first.availableTurn >= first.actualTurn - 1e-9);
});

test("generic certification construction preserves requested builds without experiment runtime imports", () => {
  const configuration = experimentalMatchConfiguration("00000000c0b00001", ["medium-generalist", "assault-brawler"]);
  assert.deepEqual(configuration.combatants.slice(0, 2).map((item) => item.buildDefinitionId), ["medium-generalist", "assault-brawler"]);
});
