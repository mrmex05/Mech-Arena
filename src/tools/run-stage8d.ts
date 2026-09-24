import { writeFileSync } from "node:fs";
import { canonicalJson } from "../core/canonical-json.js";
import { canonicalSha256 } from "../core/hashes.js";
import { deterministicBatchIdentity, runStandardBatch } from "../headless/batch-runner.js";
import { analyzeLargeCohort, largeCohortText } from "../reporting/large-cohort.js";

const output = process.argv[2] ?? "benchmarks/stage8d-corner-correction-1000";
const batch = runStandardBatch({ count: 1000, startSeed: "0000000000000000" });
const prefixMatches = batch.matches.slice(0, 100);
const prefixHash = canonicalSha256(deterministicBatchIdentity(
  { count: 100, startSeed: "0000000000000000" },
  prefixMatches,
));
const prefixAnalysis = analyzeLargeCohort(prefixMatches);
const analysis = analyzeLargeCohort(batch.matches);
const report = {
  stage: "8D",
  cohort: {
    seedSeriesVersion: batch.seedSeriesVersion,
    startSeed: batch.specification.startSeed,
    endSeed: batch.matches.at(-1)!.seed,
    count: batch.matches.length,
  },
  historicalControls: {
    stage8aPrefixHash: "1b86aab93a17bc077b098fb6d1cb8440d23218ad8819188f187be1ca52bc22d9",
    stage8bBatchHash: "05c19418df94dd51c949f64caf631cd85709ad680e5b037fa37150cd4d665baa",
  },
  prefix: {
    count: prefixMatches.length,
    batchHash: prefixHash,
    analysisHash: prefixAnalysis.deterministicHash,
    analysis: prefixAnalysis.deterministic,
  },
  batchHash: batch.deterministicHash,
  analysisHash: analysis.deterministicHash,
  performance: batch.performance,
  analysis: analysis.deterministic,
};
writeFileSync(`${output}.json`, canonicalJson(report));
writeFileSync(`${output}.txt`, `Stage 8D Corner-Waypoint Correction Validation\nPrefix batch hash: ${prefixHash}\nPrefix analysis hash: ${prefixAnalysis.deterministicHash}\n\n${largeCohortText(analysis, batch.deterministicHash, batch.performance).replace("Stage 8B Large-Cohort Validation", "Stage 8D 1,000-Match Validation")}`);
console.log(JSON.stringify({
  prefixHash,
  prefixAnalysisHash: prefixAnalysis.deterministicHash,
  batchHash: batch.deterministicHash,
  analysisHash: analysis.deterministicHash,
  performance: batch.performance,
}));
