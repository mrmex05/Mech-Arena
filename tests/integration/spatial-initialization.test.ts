import assert from "node:assert/strict";
import test from "node:test";
import { hashArenaDefinition } from "../../src/arena/arena-hash.js";
import { validateArenaDefinition } from "../../src/arena/validation.js";
import { normalizeArenaDefinition } from "../../src/arena/normalization.js";
import { SOLARIS_V01_ARENA } from "../../src/content/arenas/solaris-v01.js";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { createReplayManifest } from "../../src/core/replay-manifest.js";

const expectedPermutation = [
  "spawn-02",
  "spawn-07",
  "spawn-01",
  "spawn-05",
  "spawn-04",
  "spawn-08",
  "spawn-03",
  "spawn-06",
];

test("Solaris content has eight unique valid perimeter spawns", () => {
  assert.equal(SOLARIS_V01_ARENA.spawns.length, 8);
  assert.equal(new Set(SOLARIS_V01_ARENA.spawns.map(({ id }) => id)).size, 8);
  assert.doesNotThrow(() => validateArenaDefinition(SOLARIS_V01_ARENA, 2.4));
});

test("known seed preserves assignment and initializes position/facing", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  assert.deepEqual(match.combatants.map(({ spawnId }) => spawnId), expectedPermutation);
  assert.equal(new Set(match.combatants.map(({ spawnId }) => spawnId)).size, 8);

  for (const combatant of match.combatants) {
    const spawn = SOLARIS_V01_ARENA.spawns.find(({ id }) => id === combatant.spawnId);
    assert.ok(spawn);
    assert.deepEqual(combatant.position, spawn.position);
    assert.equal(combatant.facingRadians, spawn.facingRadians);
  }
});

test("identical seed and configuration reproduce complete spatial initialization", () => {
  const first = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  const second = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  assert.deepEqual(
    first.combatants.map(({ id, spawnId, position, facingRadians }) => ({
      id,
      spawnId,
      position,
      facingRadians,
    })),
    second.combatants.map(({ id, spawnId, position, facingRadians }) => ({
      id,
      spawnId,
      position,
      facingRadians,
    })),
  );
});

test("SPAWN_ASSIGNED events contain copied primitive spatial data", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  const events = match.events.filter(({ type }) => type === "SPAWN_ASSIGNED");
  assert.equal(events.length, 8);
  for (const event of events) {
    const payload = event.payload as {
      spawnId: string;
      position: { x: number; y: number };
      facingRadians: number;
    };
    const spawn = SOLARIS_V01_ARENA.spawns.find(({ id }) => id === payload.spawnId);
    assert.ok(spawn);
    assert.deepEqual(payload.position, spawn.position);
    assert.notEqual(payload.position, spawn.position);
    assert.equal(payload.facingRadians, spawn.facingRadians);
    assert.ok(Object.isFrozen(payload.position));
  }
});

test("arena hash is stable for identical canonical content", () => {
  const hash = hashArenaDefinition(SOLARIS_V01_ARENA);
  assert.equal(hash, hashArenaDefinition(structuredClone(SOLARIS_V01_ARENA)));
  assert.equal(
    hash,
    hashArenaDefinition({
      ...SOLARIS_V01_ARENA,
      obstacles: [...SOLARIS_V01_ARENA.obstacles].reverse(),
      spawns: [...SOLARIS_V01_ARENA.spawns].reverse(),
    }),
  );
  assert.equal(hash, "193430aa2561d8c28bbb8a8afd96908a7f0c15d02b65b137c12000cd6668a1ec");
});

test("replay inputs include authoritative arena content and its verified hash", () => {
  const match = initializeMatch(
    createStandardMatchConfiguration("0123456789abcdef"),
  );
  const manifest = createReplayManifest(match, false);
  assert.deepEqual(
    manifest.deterministicInputs.arena,
    normalizeArenaDefinition(SOLARIS_V01_ARENA),
  );
  assert.equal(
    manifest.deterministicInputs.arenaConfigurationHashSha256,
    hashArenaDefinition(SOLARIS_V01_ARENA),
  );

  const tampered = createStandardMatchConfiguration("0123456789abcdef");
  const changedArena = {
    ...structuredClone(tampered.arena),
    spawns: tampered.arena.spawns.map((spawn, index) =>
      index === 0 ? { ...spawn, position: { x: -51, y: 25 } } : spawn,
    ),
  };
  assert.throws(() => initializeMatch({ ...tampered, arena: changedArena }), /hash/u);
});
