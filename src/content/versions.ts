import type { VersionIdentities } from "../domain/versions.js";

export const VERSION_IDENTITIES: VersionIdentities = Object.freeze({
  simulatorVersion: "0.1.0-stage4b1",
  rulesVersion: "mech-rules-v0.1-stage4b1",
  contentVersion: "diagnostic-content-v0.1-stage4b1",
  arenaId: "solaris-test-arena",
  arenaVersion: "solaris-arena-v0.1",
  eventSchemaVersion: "mech-events-v1",
  rngAlgorithmVersion: "xoshiro128ss-v1",
  compatibleNodeMajor: 24,
});
