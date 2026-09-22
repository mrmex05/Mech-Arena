import assert from "node:assert/strict";
import test from "node:test";
import { VERSION_IDENTITIES } from "../../../src/content/versions.js";

test("TypeScript and node:test execute the Stage 3 source", () => {
  assert.equal(VERSION_IDENTITIES.compatibleNodeMajor, 24);
});
