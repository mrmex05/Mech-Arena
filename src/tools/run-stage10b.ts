import { writeFileSync } from "node:fs";
import { mean, percentile } from "../reporting/statistics.js";
import { ARMOR_FACINGS } from "../domain/armor.js";
import {
  STAGE10B_SCHEMA, STAGE10B_CONTROL_HASH, STAGE10B_SPEEDS, STAGE10B_TURNS, STAGE10B_TRANSITIONS,
  STAGE9A_DUEL_PAIRS, acceptedSeeds, analyzeNaturalFacing, runStage10bFlank, stage10bHash,
  type Stage10bFlankResult,
} from "../experiments/stage10b-flanking.js";

const natural=analyzeNaturalFacing();
if(natural.batchHash!==STAGE10B_CONTROL_HASH)throw new Error(`Stage 10A control changed: ${natural.batchHash}`);
const results:Stage10bFlankResult[]=[];
for(const speed of STAGE10B_SPEEDS)for(const turn of STAGE10B_TURNS)for(const transition of STAGE10B_TRANSITIONS)for(const terrain of ["OPEN","RESTRICTED"] as const){
  const pair=terrain==="OPEN"?STAGE9A_DUEL_PAIRS[0]:STAGE9A_DUEL_PAIRS[2];
  const seedValue=0x10b00000n+BigInt(STAGE10B_SPEEDS.indexOf(speed))*0x10000n+BigInt(STAGE10B_TURNS.indexOf(turn))*0x1000n+BigInt(STAGE10B_TRANSITIONS.indexOf(transition))*0x100n;
  const seeds=acceptedSeeds(seedValue.toString(16).padStart(16,"0"),2,pair);
  for(const seed of seeds)for(const orientation of ["FORWARD","REVERSED"] as const)for(const defenderResponse of ["STATIC","CLOSING"] as const)results.push(runStage10bFlank({seed,attackerSpeedId:speed.id,defenderTurnId:turn.id,transitionId:transition.id,terrain,orientation,defenderResponse}));
}
const facingSum=(rows:readonly Stage10bFlankResult[],key:"sectorTicks"|"firingOpportunities"|"attacks"|"hits"|"armorDamage"|"structureDamage")=>Object.fromEntries(ARMOR_FACINGS.map(f=>[f,rows.reduce((s,r)=>s+r[key][f],0)]));
const timing=(values:readonly number[])=>values.length?{observed:values.length,mean:mean(values),median:percentile(values,.5),p90:percentile(values,.9)}:{observed:0,mean:null,median:null,p90:null};
const summary=(rows:readonly Stage10bFlankResult[])=>{const sides=rows.flatMap(r=>r.timeToFirstSide===undefined?[]:[r.timeToFirstSide]),rears=rows.flatMap(r=>r.timeToFirstRear===undefined?[]:[r.timeToFirstRear]);return{matches:rows.length,meaningfulFlanks:rows.filter(r=>r.meaningfulFlank).length,meaningfulFlankRate:rows.filter(r=>r.meaningfulFlank).length/rows.length,timeToSide:timing(sides),timeToRear:timing(rears),sectorTicks:facingSum(rows,"sectorTicks"),firingOpportunities:facingSum(rows,"firingOpportunities"),attacks:facingSum(rows,"attacks"),hits:facingSum(rows,"hits"),armorDamage:facingSum(rows,"armorDamage"),structureDamage:facingSum(rows,"structureDamage"),rearDepletions:rows.filter(r=>r.rearArmorDepleted).length,rearLethals:rows.filter(r=>r.rearLethal).length,attacksWhileMoving:rows.reduce((s,r)=>s+r.attacksWhileMoving,0),hitsWhileMoving:rows.reduce((s,r)=>s+r.hitsWhileMoving,0),averageDistance:mean(rows.map(r=>r.averageDistance)),attackerDistanceTraveled:mean(rows.map(r=>r.attackerDistanceTraveled)),attackerAngularTravel:mean(rows.map(r=>r.attackerAngularTravel)),defenderAngularRotation:mean(rows.map(r=>r.defenderAngularRotation)),rngDraws:rows.reduce((s,r)=>s+r.rngDraws,0)};};
const cells=STAGE10B_SPEEDS.flatMap(speed=>STAGE10B_TURNS.map(turn=>({attackerSpeedId:speed.id,defenderTurnId:turn.id,summary:summary(results.filter(r=>r.spec.attackerSpeedId===speed.id&&r.spec.defenderTurnId===turn.id))})));
const terrain=["OPEN","RESTRICTED"].map(id=>({id,summary:summary(results.filter(r=>r.spec.terrain===id))}));
const transitions=STAGE10B_TRANSITIONS.map(t=>({id:t.id,summary:summary(results.filter(r=>r.spec.transitionId===t.id))}));
const responses=["STATIC","CLOSING"].map(id=>({id,summary:summary(results.filter(r=>r.spec.defenderResponse===id))}));
const repeatSpecs=results.filter((_,i)=>i%Math.max(1,Math.floor(results.length/12))===0).slice(0,12).map(r=>r.spec);
const repeatA=repeatSpecs.map(runStage10bFlank),repeatB=repeatSpecs.map(runStage10bFlank),repeatHashA=stage10bHash(repeatA),repeatHashB=stage10bHash(repeatB);if(repeatHashA!==repeatHashB)throw new Error("Stage 10B representative repeat failed");
const deterministic={schemaVersion:STAGE10B_SCHEMA,productionControl:natural,design:{matches:results.length,speeds:STAGE10B_SPEEDS,turns:STAGE10B_TURNS,transitions:STAGE10B_TRANSITIONS,terrain:[{id:"OPEN",spawnPair:STAGE9A_DUEL_PAIRS[0]},{id:"RESTRICTED",spawnPair:STAGE9A_DUEL_PAIRS[2]}],defenderResponses:["STATIC","CLOSING"],seedsPerCellTerrainOrientationResponse:2,activeTicks:1800,meaningfulFlank:"at least 30 consecutive ticks in LEFT/RIGHT/REAR plus at least one LOS/range/accuracy/thermal-legal weapon-group opportunity during flank occupancy",controlledDurability:{armor:560,structure:240,distribution:"40/20/20/20"},controller:"transition phases have equal fixed duration; defender-relative objective refreshed every 15 ticks through production pathfinding/movement; CLOSING receives a non-facing-aware objective at attacker position; firing uses Stage 5 scripted requests"},overall:summary(results),cells,terrain,responses,transitions,repeat:{specs:repeatSpecs,hash:repeatHashA},representative:results.filter(r=>r.meaningfulFlank).slice(0,8).map(r=>({spec:r.spec,eventHash:r.eventHash,stateHash:r.stateHash,...(r.timeToFirstRear===undefined?{}:{timeToFirstRear:r.timeToFirstRear}),meaningfulFlankTicks:r.meaningfulFlankTicks}))};
const report={analysisHash:stage10bHash(deterministic),deterministic};
writeFileSync("benchmarks/stage10b-flanking-analysis.json",`${JSON.stringify(report,null,2)}\n`);
const line=(label:string,s:any)=>`${label}: ${s.matches} runs; meaningful ${s.meaningfulFlanks} (${(s.meaningfulFlankRate*100).toFixed(1)}%); side observed ${s.timeToSide.observed}, rear observed ${s.timeToRear.observed}; rear depletion ${s.rearDepletions}; rear lethal ${s.rearLethals}`;
writeFileSync("benchmarks/stage10b-flanking-analysis.txt",[
  "Stage 10B — Directional Armor / Flanking Capability Analysis",`Analysis hash: ${report.analysisHash}`,`Stage 10A production control: ${natural.batchHash} (reproduced)`,`Experimental runs: ${results.length}`,line("Overall",deterministic.overall),"","Speed × defender turn:",...cells.map(c=>line(`  ${c.attackerSpeedId} speed × ${c.defenderTurnId} turn`,c.summary)),"","Defender response:",...responses.map(c=>line(`  ${c.id}`,c.summary)),"","Terrain:",...terrain.map(c=>line(`  ${c.id}`,c.summary)),"","Transitions:",...transitions.map(c=>line(`  ${c.id}`,c.summary)),"",`Repeat hash: ${repeatHashA}`,"Diagnostic counterfactual evidence only; production Balanced AI remains facing-unaware and no tuning is authorized.","",
].join("\n"));
console.log(JSON.stringify(report,null,2));
