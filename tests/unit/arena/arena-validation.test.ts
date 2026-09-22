import assert from "node:assert/strict";
import test from "node:test";
import { validateArenaDefinition } from "../../../src/arena/validation.js";
import { SOLARIS_V01_ARENA } from "../../../src/content/arenas/solaris-v01.js";
import type {
  ArenaDefinition,
  RectangleObstacleDefinition,
} from "../../../src/domain/arena.js";
import type { SpawnDefinition } from "../../../src/domain/spawn.js";

type MutableArena = Omit<ArenaDefinition, "obstacles" | "spawns"> & {
  obstacles: RectangleObstacleDefinition[];
  spawns: SpawnDefinition[];
};

function cloneArena(): MutableArena {
  return structuredClone(SOLARIS_V01_ARENA) as MutableArena;
}

test("Solaris v0.1 arena and largest diagnostic radius validate", () => {
  assert.equal(SOLARIS_V01_ARENA.width, 120);
  assert.equal(SOLARIS_V01_ARENA.height, 90);
  assert.equal(SOLARIS_V01_ARENA.obstacles.length, 5);
  assert.doesNotThrow(() => validateArenaDefinition(SOLARIS_V01_ARENA, 2.4));
});

test("arena validation rejects inverted and non-finite rectangles", () => {
  const inverted = cloneArena();
  inverted.obstacles[0] = { ...inverted.obstacles[0]!, minX: 10, maxX: 9 };
  assert.throws(() => validateArenaDefinition(inverted, 2.4), /inverted/u);

  const nonFinite = cloneArena();
  nonFinite.obstacles[0] = {
    ...nonFinite.obstacles[0]!,
    maxY: Number.POSITIVE_INFINITY,
  };
  assert.throws(() => validateArenaDefinition(nonFinite, 2.4), /finite/u);
});

test("arena validation rejects outside and duplicate obstacles", () => {
  const outside = cloneArena();
  outside.obstacles[0] = { ...outside.obstacles[0]!, maxX: 61 };
  assert.throws(() => validateArenaDefinition(outside, 2.4), /outside/u);

  const duplicate = cloneArena();
  duplicate.obstacles[1] = {
    ...duplicate.obstacles[1]!,
    id: duplicate.obstacles[0]!.id,
  };
  assert.throws(() => validateArenaDefinition(duplicate, 2.4), /Duplicate/u);
});

test("arena validation rejects spawn boundary and obstacle violations", () => {
  const outside = cloneArena();
  outside.spawns[0] = {
    ...outside.spawns[0]!,
    position: { x: -59, y: 25 },
  };
  assert.throws(() => validateArenaDefinition(outside, 2.4), /boundary/u);

  const blocked = cloneArena();
  blocked.spawns[0] = {
    ...blocked.spawns[0]!,
    position: { x: 0, y: 0 },
  };
  assert.throws(() => validateArenaDefinition(blocked, 2.4), /overlaps obstacle/u);
});

test("arena validation rejects duplicate/overlapping spawns and outward facings", () => {
  const duplicate = cloneArena();
  duplicate.spawns[1] = {
    ...duplicate.spawns[1]!,
    id: duplicate.spawns[0]!.id,
    position: { ...duplicate.spawns[0]!.position },
  };
  assert.throws(() => validateArenaDefinition(duplicate, 2.4), /Duplicate spawn/u);
  assert.throws(() => validateArenaDefinition(duplicate, 2.4), /clearance overlaps/u);

  const outward = cloneArena();
  outward.spawns[0] = {
    ...outward.spawns[0]!,
    facingRadians: outward.spawns[0]!.facingRadians + Math.PI,
  };
  assert.throws(() => validateArenaDefinition(outward, 2.4), /generally inward/u);
});

test("arena validation rejects insufficient largest-chassis clearance", () => {
  const arena = cloneArena();
  arena.spawns[0] = { ...arena.spawns[0]!, clearanceRadius: 2.3 };
  assert.throws(() => validateArenaDefinition(arena, 2.4), /smaller/u);
});
