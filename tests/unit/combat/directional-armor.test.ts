import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { classifyAttackFacing, distributeArmor, totalArmor } from "../../../src/combat/directional-armor.js";

const originAt = (degrees: number, radius = 10) => ({
  x: Math.cos(degrees * Math.PI / 180) * radius,
  y: Math.sin(degrees * Math.PI / 180) * radius,
});

test("directional distribution conserves total armor including fractions", () => {
  const armor = distributeArmor(37, { FRONT: 0.4, RIGHT: 0.2, REAR: 0.2, LEFT: 0.2 });
  assert.deepEqual(armor, { FRONT: 14.8, RIGHT: 7.4, REAR: 7.4, LEFT: 7.4 });
  assert.equal(totalArmor(armor), 37);
});

test("attack facing uses documented counter-clockwise handedness and half-open boundaries", () => {
  const position = { x: 0, y: 0 };
  const classify = (degrees: number) => classifyAttackFacing(position, 0, originAt(degrees));
  assert.equal(classify(0), "FRONT");
  assert.equal(classify(90), "LEFT");
  assert.equal(classify(180), "REAR");
  assert.equal(classify(-90), "RIGHT");
  assert.equal(classifyAttackFacing(position, 0, { x: 1, y: -1 }), "FRONT");
  assert.equal(classifyAttackFacing(position, 0, { x: 1, y: 1 }), "LEFT");
  assert.equal(classifyAttackFacing(position, 0, { x: -1, y: 1 }), "REAR");
  assert.equal(classifyAttackFacing(position, 0, { x: -1, y: -1 }), "RIGHT");
  for (const boundary of [-135, -45, 45, 135]) {
    const below = classify(boundary - 1e-7);
    const above = classify(boundary + 1e-7);
    assert.notEqual(below, above);
  }
});

test("defender rotation changes classification for identical attack geometry", () => {
  const position = { x: 0, y: 0 }, origin = { x: 10, y: 0 };
  assert.equal(classifyAttackFacing(position, 0, origin), "FRONT");
  assert.equal(classifyAttackFacing(position, Math.PI / 2, origin), "RIGHT");
  assert.equal(classifyAttackFacing(position, Math.PI, origin), "REAR");
  assert.equal(classifyAttackFacing(position, -Math.PI / 2, origin), "LEFT");
});

test("Balanced AI policy remains unaware of facing and directional armor", () => {
  const source = ["balanced-targeting", "balanced-positioning", "balanced-fire-control"]
    .map((name) => readFileSync(`src/ai/${name}.ts`, "utf8")).join("\n");
  assert.doesNotMatch(source, /armorSections|ArmorFacing|classifyAttackFacing|lethalFacing/);
});
