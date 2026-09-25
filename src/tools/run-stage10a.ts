import { writeFileSync } from "node:fs";
import { canonicalSha256 } from "../core/hashes.js";
import { runStandardBatch } from "../headless/batch-runner.js";
import { aggregateBatch } from "../reporting/aggregate.js";
import { ARMOR_FACINGS, type ArmorFacing } from "../domain/armor.js";

const batch = runStandardBatch({ count: 100, startSeed: "0000000000000000" });
const repeated = runStandardBatch({ count: 100, startSeed: "0000000000000000" });
if (batch.deterministicHash !== repeated.deterministicHash) throw new Error("Stage 10A control cohort did not repeat");
const aggregate = aggregateBatch(batch.matches);
const blank = (): Record<ArmorFacing, number> => ({ FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 });
const hits = blank(), armorDamage = blank(), structureDamage = blank(), lethal = blank();
let rearArmorDepletions = 0;
for (const telemetry of batch.matches.flatMap((match) => match.telemetry.combatants)) {
  for (const facing of ARMOR_FACINGS) {
    hits[facing] += telemetry.incomingHitsByFacing[facing];
    armorDamage[facing] += telemetry.armorDamageByFacing[facing];
    structureDamage[facing] += telemetry.structureDamageByFacing[facing];
  }
  rearArmorDepletions += telemetry.rearArmorDepletions;
  if (telemetry.lethalFacing !== undefined) lethal[telemetry.lethalFacing]++;
}
const deterministic = {
  schemaVersion: "stage10a-directional-armor-control-v1",
  seedSeries: { version: batch.seedSeriesVersion, start: batch.specification.startSeed, count: batch.specification.count },
  batchHash: batch.deterministicHash,
  outcomes: aggregate.outcomes,
  durations: aggregate.durations,
  rng: aggregate.rng,
  facing: { hits, armorDamage, structureDamage, lethal, rearArmorDepletions },
  searchPathFailures: aggregate.search.pathFailures,
};
const report = { analysisHash: canonicalSha256(deterministic), deterministic, performance: batch.performance };
writeFileSync("benchmarks/stage10a-directional-armor-control.json", `${JSON.stringify(report, null, 2)}\n`);
const facingLine = (label: string, values: Record<ArmorFacing, number>) => `${label}: ${ARMOR_FACINGS.map((facing) => `${facing} ${values[facing].toFixed(2)}`).join(", ")}`;
writeFileSync("benchmarks/stage10a-directional-armor-control.txt", [
  "Stage 10A — Directional Armor Control", `Batch hash: ${batch.deterministicHash}`, `Analysis hash: ${report.analysisHash}`,
  `Matches: ${aggregate.matchCount}`, `Outcomes: ${aggregate.outcomes.combatVictory} combat victories, ${aggregate.outcomes.zeroSurvivor} zero-survivor, ${aggregate.outcomes.hardTimeout} hard timeouts`,
  `Duration seconds: min ${aggregate.durations.minimum.toFixed(2)}, mean ${aggregate.durations.mean.toFixed(2)}, median ${aggregate.durations.median.toFixed(2)}, p90 ${aggregate.durations.p90.toFixed(2)}, p95 ${aggregate.durations.p95.toFixed(2)}, max ${aggregate.durations.maximum.toFixed(2)}`,
  facingLine("Hits", hits), facingLine("Armor damage", armorDamage), facingLine("Structure damage", structureDamage), facingLine("Lethal facings", lethal),
  `Rear armor depletions: ${rearArmorDepletions}`, `RNG draws: min ${aggregate.rng.minimum}, average ${aggregate.rng.average.toFixed(2)}, max ${aggregate.rng.maximum}`,
  `Search path failures: ${aggregate.search.pathFailures}`, `Runtime: ${(batch.performance.elapsedMilliseconds / 1000).toFixed(2)} sec; ${batch.performance.matchesPerMinute.toFixed(2)} matches/min`,
  "Mechanical control evidence only; no Stage 10B balance conclusion is authorized.", "",
].join("\n"));
console.log(JSON.stringify(report, null, 2));
