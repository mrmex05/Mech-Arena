import type { VersionIdentities } from "../domain/versions.js";

export const VERSION_IDENTITIES: VersionIdentities = Object.freeze({
  simulatorVersion: "0.1.0-combat-baseline-v01",
  rulesVersion: "mech-rules-v0.1-combat-baseline-v01",
  contentVersion: "diagnostic-content-v0.1-stage5b",
  arenaId: "solaris-test-arena",
  arenaVersion: "solaris-arena-v0.1",
  eventSchemaVersion: "mech-events-v6",
  rngAlgorithmVersion: "xoshiro128ss-v1",
  compatibleNodeMajor: 24,
});
