import { CHASSIS_DEFINITIONS } from "../content/chassis.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { CombatantConfiguration } from "../domain/combatant.js";
import type { HeadlessMatchResult } from "../domain/batch.js";
import { asId, type CombatantId } from "../domain/ids.js";
import { MatchPhase, type MatchConfiguration } from "../domain/match.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";
import { mean, percentile } from "../reporting/statistics.js";
import { totalArmor } from "../combat/directional-armor.js";
import { STAGE9A_DUEL_PAIRS, generateDuelSeedSeries } from "./stage9a-combat-analysis.js";
import { BODY_TO_DIAGONAL_LOADOUT, STAGE9B_BODY_IDS, STAGE9B_LOADOUT_IDS, createStage9bDuelConfiguration } from "./stage9b-factorial.js";

export const STAGE9C_SCHEMA = "stage9c-durability-analysis-v1" as const;
export const STAGE9C_DURABILITY_IDS = STAGE9B_BODY_IDS;
export const STAGE9C_SEEDS_PER_ORIENTATION = 3;

export interface DurabilityPackage { readonly id:string; readonly armor:number; readonly structure:number; readonly total:number; }
export const STAGE9C_DURABILITY_PACKAGES:readonly DurabilityPackage[]=Object.freeze(STAGE9C_DURABILITY_IDS.map(id=>{
  const c=CHASSIS_DEFINITIONS.find(x=>x.id===id)!;return Object.freeze({id,armor:c.armor,structure:c.structure,total:c.armor+c.structure});
}));
function durability(id:string){const value=STAGE9C_DURABILITY_PACKAGES.find(x=>x.id===id);if(!value)throw new Error(`Unknown durability ${id}`);return value;}
export function stage9cSpecimenId(bodyId:string,durabilityId:string,loadoutId:string,role:"focal"|"control"="focal"){return `stage9c:${role}:${bodyId}:${durabilityId}:${loadoutId}`;}

export function applyStage9cDurability(specimen:CombatantConfiguration,durabilityId:string):CombatantConfiguration{
  const d=durability(durabilityId);
  return {...structuredClone(specimen),buildDefinitionId:asId<"BuildDefinitionId">(stage9cSpecimenId(specimen.chassis.id,durabilityId,String(specimen.buildDefinitionId))),chassis:{...structuredClone(specimen.chassis),armor:d.armor,structure:d.structure}};
}

export function createStage9cDuelConfiguration(seed:string,focal:{bodyId:string;durabilityId:string;loadoutId:string},opponentBodyId:string,focalFirst:boolean):MatchConfiguration{
  const base=createStage9bDuelConfiguration(seed,{bodyId:focal.bodyId,loadoutId:focal.loadoutId},opponentBodyId,focalFirst);
  const focalIndex=focalFirst?0:1;const original=base.combatants[focalIndex]!;const d=durability(focal.durabilityId);
  const changed={...structuredClone(original),buildDefinitionId:asId<"BuildDefinitionId">(stage9cSpecimenId(focal.bodyId,focal.durabilityId,focal.loadoutId)),chassis:{...structuredClone(original.chassis),armor:d.armor,structure:d.structure}};
  const combatants=base.combatants.map((x,i)=>i===focalIndex?changed:structuredClone(x));
  return {...base,combatants,contentHashSha256:canonicalSha256({diagnosticStage:STAGE9C_SCHEMA,productionContentHash:base.contentHashSha256,combatants})};
}

export interface Stage9cMatch {readonly result:HeadlessMatchResult;readonly finalArmor:number;readonly finalStructure:number;readonly overkill:number;}
export function runStage9cDuel(seed:string,focal:{bodyId:string;durabilityId:string;loadoutId:string},opponentBodyId:string,focalFirst:boolean):Stage9cMatch{
  const configuration=createStage9cDuelConfiguration(seed,focal,opponentBodyId,focalFirst);const match=initializeMatch(configuration,2,8,true);
  while(match.phase!==MatchPhase.FINISHED)stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
  const id=asId<"CombatantId">(focalFirst?"combatant-01":"combatant-02"),state=match.combatants.find(x=>x.id===id)!;
  const overkill=match.events.filter(e=>e.type==="STRUCTURE_DAMAGED"&&(e.payload as any).targetId===id).reduce((s,e)=>s+Number((e.payload as any).overkill),0);
  return {result:finalizeHeadlessMatchResult(match),finalArmor:totalArmor(state.armorSections),finalStructure:state.structure,overkill};
}

export interface Stage9cCellRun {readonly bodyId:string;readonly durabilityId:string;readonly loadoutId:string;readonly matches:readonly Stage9cMatch[];readonly strata:readonly {opponentBodyId:string;spawnPair:readonly string[];orientation:"FOCAL_FIRST"|"FOCAL_SECOND";seeds:readonly string[];matches:readonly Stage9cMatch[]}[];}
function seedStart(bodyId:string,durabilityId:string,loadoutId:string,opponentBodyId:string,index:number){return(0x9c000000n+BigInt(STAGE9B_BODY_IDS.indexOf(bodyId as never))*0x10000000n+BigInt(STAGE9C_DURABILITY_IDS.indexOf(durabilityId as never))*0x1000000n+BigInt(STAGE9B_LOADOUT_IDS.indexOf(loadoutId as never))*0x100000n+BigInt(STAGE9B_BODY_IDS.indexOf(opponentBodyId as never))*0x10000n+BigInt(index)*0x100n).toString(16).padStart(16,"0");}
export function runStage9cCell(bodyId:string,durabilityId:string,loadoutId:string,seedsPerOrientation=STAGE9C_SEEDS_PER_ORIENTATION):Stage9cCellRun{
  const all:Stage9cMatch[]=[];const strata:Stage9cCellRun["strata"][number][]=[];let index=0;
  for(const opponentBodyId of STAGE9B_BODY_IDS)for(const spawnPair of STAGE9A_DUEL_PAIRS){const seeds=generateDuelSeedSeries(seedStart(bodyId,durabilityId,loadoutId,opponentBodyId,index++),seedsPerOrientation,spawnPair);for(const focalFirst of [true,false]){const matches=seeds.map(seed=>runStage9cDuel(seed,{bodyId,durabilityId,loadoutId},opponentBodyId,focalFirst));all.push(...matches);strata.push({opponentBodyId,spawnPair,orientation:focalFirst?"FOCAL_FIRST":"FOCAL_SECOND",seeds,matches});}}
  return {bodyId,durabilityId,loadoutId,matches:Object.freeze(all),strata:Object.freeze(strata)};
}

function focalSummary(run:Stage9cCellRun){const id=stage9cSpecimenId(run.bodyId,run.durabilityId,run.loadoutId),d=durability(run.durabilityId);const rows=run.matches.map(m=>({m,t:m.result.telemetry.combatants.find(t=>t.buildId===id)!}));if(rows.some(x=>!x.t))throw new Error(`Missing focal telemetry ${id}`);const liveTicks=rows.reduce((s,x)=>s+x.t.survivalTicks,0),liveMinutes=liveTicks/3600,attacks=rows.reduce((s,x)=>s+x.t.hits+x.t.misses,0),durations=rows.map(x=>x.m.result.durationSeconds),survivals=rows.map(x=>x.t.survivalSeconds);const wins=rows.filter(x=>x.m.result.winnerId===x.t.combatantId).length;const damage=rows.reduce((s,x)=>s+x.t.damageDealt,0),kos=rows.reduce((s,x)=>s+x.t.kos,0),damageTaken=rows.reduce((s,x)=>s+x.t.damageTaken,0),armorLost=rows.reduce((s,x)=>s+d.armor-x.m.finalArmor,0),structureLost=rows.reduce((s,x)=>s+d.structure-x.m.finalStructure,0),survivorRows=rows.filter(x=>x.m.finalArmor+x.m.finalStructure>0);return {matches:rows.length,victories:wins,losses:rows.length-wins-rows.filter(x=>x.m.result.finishReason==="ZERO_SURVIVOR").length,winRate:wins/rows.length,zeroSurvivorFinishes:rows.filter(x=>x.m.result.finishReason==="ZERO_SURVIVOR").length,hardTimeouts:rows.filter(x=>x.m.result.finishReason==="HARD_TIMEOUT").length,meanSurvivalSeconds:mean(survivals),medianSurvivalSeconds:percentile(survivals,.5),meanMatchDurationSeconds:mean(durations),medianMatchDurationSeconds:percentile(durations,.5),kos,damageDealt:damage,damageTaken,damagePerLiveSecond:liveTicks?damage/(liveTicks/60):0,kosPerLiveMinute:liveMinutes?kos/liveMinutes:0,shotsPerLiveMinute:liveMinutes?rows.reduce((s,x)=>s+x.t.shots,0)/liveMinutes:0,hitRate:attacks?rows.reduce((s,x)=>s+x.t.hits,0)/attacks:0,startingDurability:d.total,survivalSecondsPerDurabilityPoint:mean(survivals)/d.total,damageAbsorbedBeforeDestruction:mean(rows.filter(x=>x.m.finalStructure===0).map(x=>x.t.damageTaken)),armorFractionLost:armorLost/(d.armor*rows.length),structureFractionLost:structureLost/(d.structure*rows.length),meanRemainingDurabilityForSurvivors:mean(survivorRows.map(x=>x.m.finalArmor+x.m.finalStructure)),overkill:rows.reduce((s,x)=>s+x.m.overkill,0),heat:{normal:rows.reduce((s,x)=>s+x.t.heatStateTicks.NORMAL,0)/liveTicks,hot:rows.reduce((s,x)=>s+x.t.heatStateTicks.HOT,0)/liveTicks,critical:rows.reduce((s,x)=>s+x.t.heatStateTicks.CRITICAL,0)/liveTicks,withheld:rows.reduce((s,x)=>s+x.t.heatWithheld,0)},stationaryPercent:rows.reduce((s,x)=>s+x.t.stationaryTicks,0)/liveTicks,envelope:{below:rows.reduce((s,x)=>s+x.t.belowEnvelopeTicks,0)/Math.max(1,rows.reduce((s,x)=>s+x.t.targetDistanceSamples,0)),within:rows.reduce((s,x)=>s+x.t.withinEnvelopeTicks,0)/Math.max(1,rows.reduce((s,x)=>s+x.t.targetDistanceSamples,0)),above:rows.reduce((s,x)=>s+x.t.aboveEnvelopeTicks,0)/Math.max(1,rows.reduce((s,x)=>s+x.t.targetDistanceSamples,0))},searchEpisodes:rows.reduce((s,x)=>s+x.t.searchEpisodes,0),searchReacquisitions:rows.reduce((s,x)=>s+x.t.searchReacquisitions,0),blockedTicks:rows.reduce((s,x)=>s+x.t.blockedTicks,0),replans:rows.reduce((s,x)=>s+x.t.replans,0)};}

export function analyzeStage9cRuns(runs:readonly Stage9cCellRun[]){const cells=runs.map(run=>({bodyId:run.bodyId,durabilityId:run.durabilityId,loadoutId:run.loadoutId,nativeDurability:run.bodyId===run.durabilityId,summary:focalSummary(run),spawnRelationships:STAGE9A_DUEL_PAIRS.map(pair=>({spawnPair:pair,summary:focalSummary({...run,matches:run.strata.filter(s=>s.spawnPair.join("|")===pair.join("|")).flatMap(s=>s.matches)})}))}));const metric=(subset:typeof cells,key:"winRate"|"meanSurvivalSeconds"|"damagePerLiveSecond"|"kosPerLiveMinute")=>mean(subset.map(x=>x.summary[key]));const byBody=STAGE9B_BODY_IDS.map(bodyId=>({bodyId,durabilities:STAGE9C_DURABILITY_IDS.map(durabilityId=>{const x=cells.filter(c=>c.bodyId===bodyId&&c.durabilityId===durabilityId);return{durabilityId,winRate:metric(x,"winRate"),survivalSeconds:metric(x,"meanSurvivalSeconds"),damagePerLiveSecond:metric(x,"damagePerLiveSecond"),kosPerLiveMinute:metric(x,"kosPerLiveMinute")};})}));const byDurability=STAGE9C_DURABILITY_IDS.map(durabilityId=>({durabilityId,bodies:STAGE9B_BODY_IDS.map(bodyId=>{const x=cells.filter(c=>c.bodyId===bodyId&&c.durabilityId===durabilityId);return{bodyId,winRate:metric(x,"winRate"),survivalSeconds:metric(x,"meanSurvivalSeconds"),damagePerLiveSecond:metric(x,"damagePerLiveSecond"),kosPerLiveMinute:metric(x,"kosPerLiveMinute")};})}));const byLoadout=STAGE9B_LOADOUT_IDS.map(loadoutId=>({loadoutId,durabilities:STAGE9C_DURABILITY_IDS.map(durabilityId=>{const x=cells.filter(c=>c.loadoutId===loadoutId&&c.durabilityId===durabilityId);return{durabilityId,winRate:metric(x,"winRate"),survivalSeconds:metric(x,"meanSurvivalSeconds")};})}));return {schemaVersion:STAGE9C_SCHEMA,packages:STAGE9C_DURABILITY_PACKAGES,heldConstant:["selected body's speed","turn rate","heat capacity","cooling","equipment capacity","collision radius","selected complete loadout","global rules and AI","Solaris arena and public search points"],design:{bodies:4,durabilityPackages:4,loadouts:4,cells:64,seedsPerOrientation:STAGE9C_SEEDS_PER_ORIENTATION,matchesPerCell:72,totalMatches:runs.reduce((s,r)=>s+r.matches.length,0),spawnPairs:STAGE9A_DUEL_PAIRS,controlOpponents:STAGE9B_BODY_IDS.map(bodyId=>({bodyId,loadoutId:BODY_TO_DIAGONAL_LOADOUT[bodyId]}))},cells,contrasts:{sameBodyDifferentDurability:byBody,sameDurabilityDifferentBody:byDurability,loadoutDurability:byLoadout}};}
export function stage9cRunEvidence(run:Stage9cCellRun){return run.matches.map(x=>({seed:x.result.seed,finishReason:x.result.finishReason,durationTicks:x.result.durationTicks,...(x.result.winnerId===undefined?{}:{winnerId:x.result.winnerId}),eventHash:x.result.eventHash,finalStateHash:x.result.finalStateHash,telemetryHash:x.result.telemetryHash,rngDrawCount:x.result.rngDrawCount,finalArmor:x.finalArmor,finalStructure:x.finalStructure,overkill:x.overkill}));}
export function stage9cHash(value:unknown){return canonicalSha256(value);}
