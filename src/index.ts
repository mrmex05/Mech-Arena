export { BUILD_DEFINITIONS } from "./content/builds.js";
export { CHASSIS_DEFINITIONS } from "./content/chassis.js";
export { WEAPON_DEFINITIONS } from "./content/equipment.js";
export { ACCURACY_RULES, HEAT_RULES } from "./content/combat-rules.js";
export { BALANCED_AI_CONFIG } from "./content/balanced-ai.js";
export { createStandardMatchConfiguration } from "./content/standard-match.js";
export {
  createStandardBenchmarkCombatants,
  STANDARD_SPAWN_IDS,
} from "./content/standard-benchmark.js";
export { VERSION_IDENTITIES } from "./content/versions.js";
export { SOLARIS_V01_ARENA } from "./content/arenas/solaris-v01.js";
export { hashArenaDefinition } from "./arena/arena-hash.js";
export { normalizeArenaDefinition } from "./arena/normalization.js";
export {
  GEOMETRY_EPSILON,
  SCALAR_EPSILON,
  centeredBounds,
  circleOverlapsRectangle,
  circleWithinBounds,
  distance,
  distanceSquared,
  normalizeAngleRadians,
  pointInBounds,
  pointInRectangle,
  segmentIntersectsRectangle,
} from "./arena/geometry.js";
export { hasDirectLineOfSight } from "./arena/line-of-sight.js";
export {
  ArenaValidationError,
  validateArenaDefinition,
  validateRectangleDefinition,
} from "./arena/validation.js";
export { canonicalJson, canonicalUtf8 } from "./core/canonical-json.js";
export { initializeMatch } from "./core/initialize-match.js";
export {
  DeterministicRng,
  expandSeedHex64,
  normalizeSeedHex64,
  parseSeedHex64,
  RNG_ALGORITHM_VERSION,
} from "./core/prng.js";
export {
  createReplayManifest,
  normalizeReplayManifest,
} from "./core/replay-manifest.js";
export { createMatchSnapshot, hashFinalState } from "./core/snapshots.js";
export { APPROVED_FUTURE_TICK_PHASES, stepMatch } from "./core/step-match.js";
export { advanceScheduledTick, secondsToTicks } from "./core/time.js";
export {
  hashRulesConfiguration,
  normalizeAccuracyRulesConfiguration,
  normalizeAuthoritativeMovementConfiguration,
  normalizeHeatRulesConfiguration,
  normalizeBalancedAiConfiguration,
  rulesConfigurationIdentity,
} from "./core/rules-configuration-identity.js";
export { ARMOR_FACINGS } from "./domain/armor.js";
export type { ArmorFacing, DirectionalArmor, DirectionalArmorDistribution } from "./domain/armor.js";
export { classifyAttackFacing, distributeArmor, totalArmor } from "./combat/directional-armor.js";
export { validateDefinitions, validateStandardCombatants } from "./core/validation.js";
export { MatchPhase } from "./domain/match.js";
export { hashEventStream, serializeEventStream } from "./events/event-serialization.js";
export * from "./arena/movement.js";
export * from "./arena/path-clearance.js";
export * from "./arena/pathfinding.js";
export * from "./combat/accuracy.js";
export * from "./combat/heat.js";
export * from "./combat/range.js";
export { stepThermal } from "./combat/thermal-update.js";
export * from "./combat/firing.js";
export * from "./combat/attacks.js";
export * from "./combat/damage.js";
export * from "./ai/balanced-targeting.js";
export * from "./ai/engagement-envelope.js";
export * from "./ai/balanced-positioning.js";
export * from "./ai/balanced-search.js";
export * from "./ai/balanced-fire-control.js";
export { TELEMETRY_CONFIG } from "./content/telemetry.js";
export * from "./telemetry/accumulator.js";
export * from "./headless/seed-series.js";
export * from "./headless/single-match.js";
export * from "./headless/batch-runner.js";
export * from "./reporting/statistics.js";
export * from "./reporting/aggregate.js";
export * from "./reporting/format.js";
