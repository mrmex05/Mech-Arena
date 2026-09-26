import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateStage10iPolicy, runStage10i, stage10iHash, stage10iRouteStaleness } from "../../src/experiments/stage10i-facing-tactics.js";
import { runStandardBatch } from "../../src/headless/batch-runner.js";
import { STAGE10B_CONTROL_HASH } from "../../src/experiments/stage10b-flanking.js";

const input = { hasPerceivedTarget: true, distanceToTarget: 24, ownMaximumSpeed: 7.5, currentSector: "FRONT", routeAvailable: true, routeCost: 30, routeLength: 4, ownFrontArmor: 40, ownRearArmor: 20, commitmentRemaining: 0, currentMode: "ENGAGE_FRONTALLY" } as const;

test("one generic policy selects modes from copied capability and geometry", () => {
  assert.equal(evaluateStage10iPolicy(input).mode, "ANGULAR_ATTACK");
  assert.equal(evaluateStage10iPolicy({ ...input, ownMaximumSpeed: 3 }).mode, "FACING_DEFENSE");
  assert.equal(evaluateStage10iPolicy({ ...input, routeAvailable: false }).mode, "ENGAGE_FRONTALLY");
  assert.equal(evaluateStage10iPolicy({ ...input, hasPerceivedTarget: false }).mode, "RECOVER_REASSESS");
});

test("commitment and predeclared staleness are bounded and deterministic", () => {
  assert.equal(evaluateStage10iPolicy({ ...input, ownMaximumSpeed: 3, currentMode: "ANGULAR_ATTACK", commitmentRemaining: 1 }).mode, "ANGULAR_ATTACK");
  assert.equal(stage10iRouteStaleness({ centerDisplacement: 12.01, targetRotation: 0, ageTicks: 0, noProgressTicks: 0, routeValid: true }), "CENTER_DISPLACED");
  assert.equal(stage10iRouteStaleness({ centerDisplacement: 0, targetRotation: 0, ageTicks: 300, noProgressTicks: 0, routeValid: true }), "COMMITMENT_EXPIRED");
  assert.equal(stage10iRouteStaleness({ centerDisplacement: 0, targetRotation: 0, ageTicks: 0, noProgressTicks: 119, routeValid: true }), undefined);
});

test("same policy yields asymmetric capability behavior and repeats without policy RNG", () => {
  const spec = { seed: "0000000010i00001".replace("i", "1"), firstCapability: "light", secondCapability: "assault", reverseRatio: 0.4, terrain: "OPEN", flank: "CCW" } as const;
  const a = runStage10i(spec), b = runStage10i(spec);
  assert.equal(stage10iHash(a), stage10iHash(b));
  assert.equal(a.rngDraws, b.rngDraws);
  assert.ok(a.combatants[0]!.modeTicks.ANGULAR_ATTACK > 0);
  assert.ok(a.combatants[1]!.modeTicks.FACING_DEFENSE > 0);
  assert.ok(Object.values(a.combatants[0]!.shotsByMode).reduce((x, y) => x + y, 0) > 0);
});

test("terrain, reverse controls, and symmetric policy runs remain deterministic", () => {
  for (const terrain of ["OBSTACLE_ADJACENT", "BOUNDARY_ADJACENT", "CONGESTION"] as const) {
    const spec = { seed: "0000000010101002", firstCapability: "medium", secondCapability: "assault", reverseRatio: 0.25, terrain, flank: "CW" } as const;
    assert.equal(stage10iHash(runStage10i(spec)), stage10iHash(runStage10i(spec)));
  }
  const equal = runStage10i({ seed: "0000000010101003", firstCapability: "assault", secondCapability: "assault", reverseRatio: 0.5, terrain: "OPEN", flank: "CCW" });
  assert.ok(equal.combatants.every(x => x.decisions > 0));
});

test("information boundary and production opt-in remain structural", () => {
  const source = readFileSync("src/experiments/stage10i-facing-tactics.ts", "utf8");
  const policy = source.slice(source.indexOf("export function evaluateStage10iPolicy"), source.indexOf("export type Stage10iStaleness"));
  assert.doesNotMatch(policy, /buildDefinitionId|chassisClass|combatantId|spawnId|target.*armor/i);
  const production = readFileSync("src/ai/balanced-positioning.ts", "utf8") + readFileSync("src/core/step-match.ts", "utf8");
  assert.doesNotMatch(production, /stage10i|ANGULAR_ATTACK|FACING_DEFENSE/);
});

test("production directional control remains exact", () => {
  assert.equal(runStandardBatch({ count: 100, startSeed: "0000000000000000" }).deterministicHash, STAGE10B_CONTROL_HASH);
});
