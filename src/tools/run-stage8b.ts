import { writeFileSync } from "node:fs";
import { canonicalJson } from "../core/canonical-json.js";
import { canonicalSha256 } from "../core/hashes.js";
import { deterministicBatchIdentity, runStandardBatch } from "../headless/batch-runner.js";
import { analyzeLargeCohort, largeCohortText } from "../reporting/large-cohort.js";

const EXPECTED_PREFIX_HASH="1b86aab93a17bc077b098fb6d1cb8440d23218ad8819188f187be1ca52bc22d9";
const output=process.argv[2]??"benchmarks/stage8b-validation-1000";
const batch=runStandardBatch({count:1000,startSeed:"0000000000000000"});
const prefixHash=canonicalSha256(deterministicBatchIdentity({count:100,startSeed:"0000000000000000"},batch.matches.slice(0,100)));
if(prefixHash!==EXPECTED_PREFIX_HASH)throw new Error(`Stage 8A prefix mismatch: ${prefixHash}`);
const analysis=analyzeLargeCohort(batch.matches);
const report={stage:"8B",cohort:{seedSeriesVersion:batch.seedSeriesVersion,startSeed:batch.specification.startSeed,endSeed:batch.matches.at(-1)!.seed,count:batch.matches.length},stage8aPrefix:{count:100,expectedHash:EXPECTED_PREFIX_HASH,actualHash:prefixHash,verified:true},batchHash:batch.deterministicHash,analysisHash:analysis.deterministicHash,performance:batch.performance,analysis:analysis.deterministic};
writeFileSync(`${output}.json`,canonicalJson(report));
writeFileSync(`${output}.txt`,largeCohortText(analysis,batch.deterministicHash,batch.performance));
console.log(JSON.stringify({prefixHash,batchHash:batch.deterministicHash,analysisHash:analysis.deterministicHash,performance:batch.performance}));
