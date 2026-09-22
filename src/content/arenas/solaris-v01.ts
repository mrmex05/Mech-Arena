import type { ArenaDefinition } from "../../domain/arena.js";
import { asId } from "../../domain/ids.js";

export const SOLARIS_V01_ARENA: ArenaDefinition = Object.freeze({
  id: asId<"ArenaId">("solaris-test-arena"),
  version: "solaris-arena-v0.1",
  width: 120,
  height: 90,
  obstacles: Object.freeze([
    {
      id: "central-block",
      shape: "rectangle" as const,
      minX: -8,
      minY: -6,
      maxX: 8,
      maxY: 6,
    },
    {
      id: "northwest-block",
      shape: "rectangle" as const,
      minX: -31,
      minY: 10,
      maxX: -19,
      maxY: 20,
    },
    {
      id: "northeast-block",
      shape: "rectangle" as const,
      minX: 19,
      minY: 10,
      maxX: 31,
      maxY: 20,
    },
    {
      id: "southwest-block",
      shape: "rectangle" as const,
      minX: -31,
      minY: -20,
      maxX: -19,
      maxY: -10,
    },
    {
      id: "southeast-block",
      shape: "rectangle" as const,
      minX: 19,
      minY: -20,
      maxX: 31,
      maxY: -10,
    },
  ]),
  spawns: Object.freeze([
    { id: asId<"SpawnId">("spawn-01"), position: { x: -52, y: 25 }, facingRadians: -0.4487233440107211, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-02"), position: { x: -34, y: 38 }, facingRadians: -0.8408966686431651, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-03"), position: { x: 34, y: 38 }, facingRadians: -2.300695984946628, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-04"), position: { x: 52, y: 25 }, facingRadians: -2.692869309890853, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-05"), position: { x: 52, y: -25 }, facingRadians: 2.692869309890853, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-06"), position: { x: 34, y: -38 }, facingRadians: 2.300695984946628, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-07"), position: { x: -34, y: -38 }, facingRadians: 0.8408966686431651, clearanceRadius: 3 },
    { id: asId<"SpawnId">("spawn-08"), position: { x: -52, y: -25 }, facingRadians: 0.4487233440107211, clearanceRadius: 3 },
  ]),
});
