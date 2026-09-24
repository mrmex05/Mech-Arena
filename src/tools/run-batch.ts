import { writeFileSync } from "node:fs";
import { runStandardBatch } from "../headless/batch-runner.js";
import { batchReportJson, batchReportText } from "../reporting/format.js";
const count=Number(process.argv[2]??"1"), startSeed=process.argv[3]??"0000000000000000", output=process.argv[4];
const batch=runStandardBatch({count,startSeed}); const text=batchReportText(batch); console.log(text);
if(output!==undefined){writeFileSync(`${output}.json`,batchReportJson(batch));writeFileSync(`${output}.txt`,text);}
