import type { VersionIdentities } from "../domain/versions.js";

export const VERSION_IDENTITIES: VersionIdentities = Object.freeze({
  simulatorVersion: "0.1.0-stage8a",
  rulesVersion: "mech-rules-v0.1-stage8a",
  contentVersion: "diagnostic-content-v0.1-stage5b",
  arenaId: "solaris-test-arena",
  arenaVersion: "solaris-arena-v0.1",
  eventSchemaVersion: "mech-events-v5",
  rngAlgorithmVersion: "xoshiro128ss-v1",
  compatibleNodeMajor: 24,
});
