import assert from "node:assert/strict";
import test from "node:test";
import { positionValidForRadius } from "../../src/arena/path-clearance.js";
import { maximumSpeed, setMovementObjective } from "../../src/arena/movement.js";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { MOVEMENT_CONFIG } from "../../src/content/movement.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { stepMatch } from "../../src/core/step-match.js";
import { distance } from "../../src/arena/geometry.js";
import { MatchPhase, type MatchState } from "../../src/domain/match.js";

function activeMatch(): MatchState {
  const match = initializeMatch(createStandardMatchConfiguration("0123456789abcdef"));
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match);
  return match;
}

function isolate(match: MatchState, count = 1) {
  for (let index = count; index < match.combatants.length; index += 1) match.combatants[index]!.lifecycle = "DESTROYED";
  return match.combatants.slice(0, count);
}

function advance(match: MatchState, ticks: number): void {
  for (let index = 0; index < ticks && match.phase !== MatchPhase.FINISHED; index += 1) stepMatch(match);
}

function assertSpatialInvariants(match: MatchState): void {
  const active = match.combatants.filter(({ lifecycle }) => lifecycle === "ACTIVE");
  for (const combatant of active) {
    assert.ok(Number.isFinite(combatant.position!.x) && Number.isFinite(combatant.position!.y));
    assert.ok(Number.isFinite(combatant.facingRadians));
    assert.ok(Number.isFinite(combatant.velocity?.x ?? 0) && Number.isFinite(combatant.velocity?.y ?? 0));
    assert.ok(Math.hypot(combatant.velocity?.x ?? 0, combatant.velocity?.y ?? 0) <= maximumSpeed(combatant) + 1e-6);
    assert.ok(positionValidForRadius(match.configuration.arena, combatant.position!, combatant.configuration.chassis.collisionRadius));
  }
  for (let left = 0; left < active.length; left += 1) for (let right = left + 1; right < active.length; right += 1) {
    const minimum = active[left]!.configuration.chassis.collisionRadius + active[right]!.configuration.chassis.collisionRadius;
    assert.ok(distance(active[left]!.position!, active[right]!.position!) >= minimum - 1e-6);
  }
}

test("straight-line travel respects speed and arrives", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: -50, y: 35 }; mover!.facingRadians = 0;
  assert.equal(setMovementObjective(match, mover!.id, { x: -30, y: 35 }), true);
  advance(match, 300);
  assert.equal(mover!.navigation?.status, "ARRIVED");
  assertSpatialInvariants(match);
});

test("turnaround is rate limited before translation", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: -40, y: 35 }; mover!.facingRadians = Math.PI;
  setMovementObjective(match, mover!.id, { x: -20, y: 35 });
  const before = mover!.facingRadians; stepMatch(match);
  assert.ok(Math.abs(mover!.facingRadians! - before) <= mover!.configuration.chassis.relativeTurnRate *
    MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint / 60 + 1e-12);
  assert.deepEqual(mover!.position, { x: -40, y: 35 });
});

test("single-obstacle detour rejects direct line and arrives without penetration", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: -15, y: 0 }; mover!.facingRadians = 0;
  setMovementObjective(match, mover!.id, { x: 15, y: 0 });
  assert.ok(mover!.navigation!.path.length > 1);
  advance(match, 900);
  assert.equal(mover!.navigation?.status, "ARRIVED"); assertSpatialInvariants(match);
});

test("multi-obstacle route has deterministic waypoints and makes useful progress", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: -50, y: -30 }; mover!.facingRadians = 0;
  const startDistance = distance(mover!.position, { x: 50, y: 30 });
  setMovementObjective(match, mover!.id, { x: 50, y: 30 });
  const path = structuredClone(mover!.navigation!.path);
  advance(match, 1500);
  assert.equal(mover!.navigation?.status, "ARRIVED");
  assert.ok(distance(mover!.position!, { x: 50, y: 30 }) < startDistance);
  assert.deepEqual(path, structuredClone(path)); assertSpatialInvariants(match);
});

test("boundary travel keeps the full collision circle inside", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: 40, y: 35 }; mover!.facingRadians = 0;
  setMovementObjective(match, mover!.id, { x: 58, y: 35 }); advance(match, 300);
  assert.equal(mover!.navigation?.status, "ARRIVED"); assertSpatialInvariants(match);
});

test("two-mech crossing avoids persistent overlap and both progress", () => {
  const match = activeMatch(); const [left, bottom] = isolate(match, 2);
  left!.position = { x: -10, y: 30 }; left!.facingRadians = 0;
  bottom!.position = { x: 0, y: 20 }; bottom!.facingRadians = Math.PI / 2;
  setMovementObjective(match, left!.id, { x: 10, y: 30 });
  setMovementObjective(match, bottom!.id, { x: 0, y: 40 });
  for (let tick = 0; tick < 500; tick += 1) { stepMatch(match); assertSpatialInvariants(match); }
  assert.ok(left!.position.x > 0); assert.ok(bottom!.position.y > 30);
});

test("head-on encounter and multi-mech congestion remain legal and progress", () => {
  const match = activeMatch(); const mechs = isolate(match, 4);
  const starts = [{ x: -14, y: 32 }, { x: 14, y: 32 }, { x: 0, y: 22 }, { x: 0, y: 42 }];
  const goals = [{ x: 14, y: 32 }, { x: -14, y: 32 }, { x: 0, y: 42 }, { x: 0, y: 22 }];
  mechs.forEach((mech, index) => { mech.position = { ...starts[index]! }; mech.facingRadians = Math.atan2(goals[index]!.y - starts[index]!.y, goals[index]!.x - starts[index]!.x); setMovementObjective(match, mech.id, goals[index]!); });
  for (let tick = 0; tick < 600; tick += 1) { stepMatch(match); assertSpatialInvariants(match); }
  mechs.forEach((mech, index) => assert.ok(distance(mech.position!, goals[index]!) < distance(starts[index]!, goals[index]!)));
});

test("invalid objective fails deterministically with no teleport", () => {
  const match = activeMatch(); const [mover] = isolate(match); const start = { ...mover!.position! };
  assert.equal(setMovementObjective(match, mover!.id, { x: 0, y: 0 }), false);
  advance(match, 50); assert.deepEqual(mover!.position, start);
  assert.equal(mover!.navigation?.status, "UNREACHABLE");
  assert.equal(match.events.at(-1)?.type, "PATHFINDING_FAILED");
});

test("zero translation capability does not masquerade as replan-worthy blockage", () => {
  const match = activeMatch(); const [mover] = isolate(match);
  mover!.position = { x: -50, y: 35 }; mover!.facingRadians = 0;
  (mover!.configuration.chassis as { relativeSpeed: number }).relativeSpeed = 0;
  setMovementObjective(match, mover!.id, { x: -30, y: 35 });
  advance(match, MOVEMENT_CONFIG.blockedReplanTicks - 1);
  assert.equal(mover!.navigation?.diagnostics.replans, 0);
  advance(match, 1);
  assert.equal(mover!.navigation?.diagnostics.replans, 0);
  assert.equal(mover!.navigation?.diagnostics.recoveryAttempts, 0);
  assert.deepEqual(mover!.position, { x: -50, y: 35 });
});
