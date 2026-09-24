import { performance } from "node:perf_hooks";
import { canonicalSha256 } from "../core/hashes.js";
import type { BatchExecution, BatchSpecification } from "../domain/batch.js";
import { aggregateBatch } from "../reporting/aggregate.js";
import { generateSeedSeries, SEED_SERIES_VERSION } from "./seed-series.js";
import { runHeadlessMatch } from "./single-match.js";

export function deterministicBatchIdentity(specification: BatchSpecification, matches: readonly ReturnType<typeof runHeadlessMatch>[]): object { return {seedSeriesVersion:SEED_SERIES_VERSION,specification:{count:specification.count,startSeed:specification.startSeed},matches:matches.map(m=>({seed:m.seed,finishReason:m.finishReason,durationTicks:m.durationTicks,...(m.winnerId===undefined?{}:{winnerId:m.winnerId}),eventHash:m.eventHash,finalStateHash:m.finalStateHash,telemetryHash:m.telemetryHash,rngDrawCount:m.rngDrawCount,outliers:m.outliers})) ,aggregate:aggregateBatch(matches)}; }
export function runStandardBatch(specification: BatchSpecification): BatchExecution { if(!Number.isInteger(specification.count)||specification.count<=0)throw new Error("Batch count must be a positive integer"); const seeds=generateSeedSeries(specification.startSeed,specification.count), start=performance.now(), matches=seeds.map((seed)=>runHeadlessMatch(seed)), elapsed=performance.now()-start; const normalized={...specification,startSeed:seeds[0]!}; const identity=deterministicBatchIdentity(normalized,matches); return {seedSeriesVersion:SEED_SERIES_VERSION,specification:normalized,matches:Object.freeze(matches),deterministicHash:canonicalSha256(identity),performance:{elapsedMilliseconds:elapsed,matchesPerMinute:elapsed===0?0:matches.length*60000/elapsed}}; }
