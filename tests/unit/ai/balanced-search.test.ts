import test from "node:test";
import assert from "node:assert/strict";
import { stepBalancedSearch } from "../../../src/ai/balanced-search.js";
import { activeMatch, setArmor } from "../../helpers/combat.js";

function isolateSearchActor() {
  const match = activeMatch();
  const actor = match.combatants[0]!;
  actor.ai.targetMemories = [];
  delete actor.ai.currentTargetId;
  delete actor.ai.movementObjective;
  delete actor.navigation;
  return { match, actor };
}

test("no-target combatant enters deterministic zero-RNG search without hidden enemy knowledge", () => {
  const first = isolateSearchActor();
  const before = first.match.rngDrawCount;
  stepBalancedSearch(first.match, new Set([first.actor.id]));
  const objective = structuredClone(first.actor.ai.search?.objective);
  assert.ok(first.actor.ai.search);
  assert.ok(objective);
  assert.equal(first.match.rngDrawCount, before);

  const second = isolateSearchActor();
  for (const enemy of second.match.combatants.slice(1)) {
    enemy.position = { x: enemy.position!.x * -0.37, y: enemy.position!.y * 0.19 };
    enemy.velocity = { x: 123, y: -456 };
    setArmor(enemy, 1);
    enemy.structure = 1;
  }
  stepBalancedSearch(second.match, new Set([second.actor.id]));
  assert.deepEqual(second.actor.ai.search?.objective, objective);
  assert.equal(second.match.rngDrawCount, before);
});

test("valid targets prevent search and reacquisition ends an existing search", () => {
  const { match, actor } = isolateSearchActor();
  actor.ai.currentTargetId = match.combatants[1]!.id;
  stepBalancedSearch(match, new Set([actor.id]));
  assert.equal(actor.ai.search, undefined);

  delete actor.ai.currentTargetId;
  stepBalancedSearch(match, new Set([actor.id]));
  assert.ok(actor.ai.search);
  actor.ai.currentTargetId = match.combatants[1]!.id;
  stepBalancedSearch(match, new Set());
  assert.equal(actor.ai.search, undefined);
  assert.equal(match.events.at(-1)?.type, "SEARCH_ENDED");
});

test("reached objectives progress and persistent search produces no per-tick event spam", () => {
  const { match, actor } = isolateSearchActor();
  stepBalancedSearch(match, new Set([actor.id]));
  const firstObjective = structuredClone(actor.ai.search!.objective!);
  const eventCount = match.events.length;
  stepBalancedSearch(match, new Set());
  assert.equal(match.events.length, eventCount);

  actor.position = { ...firstObjective };
  actor.navigation!.status = "ARRIVED";
  stepBalancedSearch(match, new Set([actor.id]));
  assert.notDeepEqual(actor.ai.search!.objective, firstObjective);
  assert.ok(match.events.some((event) => event.type === "SEARCH_OBJECTIVE_REACHED"));

  const secondObjective = structuredClone(actor.ai.search!.objective!);
  actor.navigation!.status = "UNREACHABLE";
  stepBalancedSearch(match, new Set([actor.id]));
  assert.notDeepEqual(actor.ai.search!.objective, secondObjective);
  assert.notDeepEqual(actor.position, actor.ai.search!.objective);
});
