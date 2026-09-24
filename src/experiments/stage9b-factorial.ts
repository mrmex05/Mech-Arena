import { BUILD_DEFINITIONS } from "../content/builds.js";
import { CHASSIS_DEFINITIONS } from "../content/chassis.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { instantiateBuild } from "../content/standard-benchmark.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { CombatantConfiguration } from "../domain/combatant.js";
import { asId, type CombatantId } from "../domain/ids.js";
import { MatchPhase, type MatchConfiguration } from "../domain/match.js";
import type { HeadlessMatchResult } from "../domain/batch.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";
import { STAGE9A_DUEL_PAIRS, generateDuelSeedSeries, summarizeCombatants, summarizeMatches, summarizeWeapons } from "./stage9a-combat-analysis.js";

export const STAGE9B_SCHEMA = "stage9b-chassis-loadout-factorial-v1" as const;
export const STAGE9B_BODY_IDS = Object.freeze(["light", "medium", "heavy", "assault"] as const);
export const STAGE9B_LOADOUT_IDS = Object.freeze(["light-skirmisher", "medium-generalist", "heavy-fire-support", "assault-brawler"] as const);
export const BODY_TO_DIAGONAL_LOADOUT = Object.freeze({light:"light-skirmisher",medium:"medium-generalist",heavy:"heavy-fire-support",assault:"assault-brawler"} as const);

function requireBuild(id:string){const value=BUILD_DEFINITIONS.find(x=>x.id===id);if(!value)throw new Error(`Unknown loadout ${id}`);return value;}
function requireBody(id:string){const value=CHASSIS_DEFINITIONS.find(x=>x.id===id);if(!value)throw new Error(`Unknown body ${id}`);return value;}
export function specimenId(bodyId:string,loadoutId:string,role:"focal"|"control"="focal"){return `stage9b:${role}:${bodyId}:${loadoutId}`;}

export function createStage9bSpecimen(combatantId:CombatantId,bodyId:string,loadoutId:string,role:"focal"|"control"="focal"):CombatantConfiguration{
  const loadout=instantiateBuild(combatantId,requireBuild(loadoutId)); const body=requireBody(bodyId);
  return {...loadout,buildDefinitionId:asId<"BuildDefinitionId">(specimenId(bodyId,loadoutId,role)),chassisDefinitionId:body.id,chassis:structuredClone(body)};
}

export function createStage9bDuelConfiguration(seed:string,focal:{bodyId:string;loadoutId:string},opponentBodyId:string,focalFirst:boolean):MatchConfiguration{
  const opponentLoadout=(BODY_TO_DIAGONAL_LOADOUT as Record<string,string>)[opponentBodyId];if(!opponentLoadout)throw new Error(`Unknown opponent body ${opponentBodyId}`);
  const first=asId<"CombatantId">("combatant-01"),second=asId<"CombatantId">("combatant-02");
  const focalConfig=createStage9bSpecimen(focalFirst?first:second,focal.bodyId,focal.loadoutId,"focal");
  const controlConfig=createStage9bSpecimen(focalFirst?second:first,opponentBodyId,opponentLoadout,"control");
  const base=createStandardMatchConfiguration(seed);const combatants=focalFirst?[focalConfig,controlConfig]:[controlConfig,focalConfig];
  return {...base,combatants,contentHashSha256:canonicalSha256({diagnosticStage:STAGE9B_SCHEMA,productionContentHash:base.contentHashSha256,combatants})};
}

export function runStage9bDuel(seed:string,focal:{bodyId:string;loadoutId:string},opponentBodyId:string,focalFirst:boolean):HeadlessMatchResult{
  const match=initializeMatch(createStage9bDuelConfiguration(seed,focal,opponentBodyId,focalFirst),2,8,true);while(match.phase!==MatchPhase.FINISHED)stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});return finalizeHeadlessMatchResult(match);
}

export interface Stage9bCellRun {readonly bodyId:string;readonly loadoutId:string;readonly matches:readonly HeadlessMatchResult[];readonly strata:readonly {opponentBodyId:string;spawnPair:readonly string[];orientation:"FOCAL_FIRST"|"FOCAL_SECOND";seeds:readonly string[];matches:readonly HeadlessMatchResult[]}[];}
function seedStart(bodyId:string,loadoutId:string,opponentBodyId:string,index:number){return(0x9b000000n+BigInt(STAGE9B_BODY_IDS.indexOf(bodyId as any))*0x1000000n+BigInt(STAGE9B_LOADOUT_IDS.indexOf(loadoutId as any))*0x100000n+BigInt(STAGE9B_BODY_IDS.indexOf(opponentBodyId as any))*0x10000n+BigInt(index)*0x100n).toString(16).padStart(16,"0");}
export function runStage9bCell(bodyId:string,loadoutId:string,seedsPerOrientation=10):Stage9bCellRun{
  const all:HeadlessMatchResult[]=[];const strata:Stage9bCellRun["strata"][number][]=[];let index=0;
  for(const opponentBodyId of STAGE9B_BODY_IDS)for(const spawnPair of STAGE9A_DUEL_PAIRS){const start=seedStart(bodyId,loadoutId,opponentBodyId,index++);const seeds=generateDuelSeedSeries(start,seedsPerOrientation,spawnPair);for(const focalFirst of [true,false]){const matches=seeds.map(seed=>runStage9bDuel(seed,{bodyId,loadoutId},opponentBodyId,focalFirst));all.push(...matches);strata.push({opponentBodyId,spawnPair,orientation:focalFirst?"FOCAL_FIRST":"FOCAL_SECOND",seeds,matches});}}
  return {bodyId,loadoutId,matches:Object.freeze(all),strata:Object.freeze(strata)};
}

function focalSummary(run:Stage9bCellRun){const id=specimenId(run.bodyId,run.loadoutId,"focal");const metrics=summarizeCombatants(run.matches,t=>t.buildId).find(x=>x.id===id);if(!metrics)throw new Error(`Missing focal metrics ${id}`);const rows=run.matches.flatMap(m=>m.telemetry.combatants.filter(t=>t.buildId===id));const wins=run.matches.filter(m=>{const winner=m.placements.find(p=>p.combatantId===m.winnerId);return winner?.buildId===id;}).length;const survivals=rows.map(t=>t.survivalSeconds).sort((a,b)=>a-b);return {...metrics,matches:run.matches.length,victories:wins,zeroSurvivorFinishes:run.matches.filter(m=>m.finishReason==="ZERO_SURVIVOR").length,hardTimeouts:run.matches.filter(m=>m.finishReason==="HARD_TIMEOUT").length,medianSurvivalSeconds:survivals.length%2?survivals[(survivals.length-1)/2]:(survivals[survivals.length/2-1]!+survivals[survivals.length/2]!)/2,volleys:rows.reduce((s,t)=>s+t.volleys,0),searchReacquisitions:rows.reduce((s,t)=>s+t.searchReacquisitions,0),rngDraws:run.matches.reduce((s,m)=>s+m.rngDrawCount,0)};}
export function analyzeStage9bRuns(runs:readonly Stage9bCellRun[]){const cells=runs.map(run=>{const summary=focalSummary(run);return {bodyId:run.bodyId,loadoutId:run.loadoutId,summary,opponents:STAGE9B_BODY_IDS.map(opponentBodyId=>{const matches=run.strata.filter(x=>x.opponentBodyId===opponentBodyId).flatMap(x=>x.matches);const temp={...run,matches};return {opponentBodyId,summary:focalSummary(temp),orientations:(["FOCAL_FIRST","FOCAL_SECOND"] as const).map(orientation=>{const subset=run.strata.filter(x=>x.opponentBodyId===opponentBodyId&&x.orientation===orientation).flatMap(x=>x.matches);return {orientation,summary:focalSummary({...run,matches:subset})};}),spawnRelationships:STAGE9A_DUEL_PAIRS.map(pair=>{const p=pair.join("|");const subset=run.strata.filter(x=>x.opponentBodyId===opponentBodyId&&x.spawnPair.join("|")===p).flatMap(x=>x.matches);return {spawnPair:pair,summary:focalSummary({...run,matches:subset}),orientations:(["FOCAL_FIRST","FOCAL_SECOND"] as const).map(orientation=>{const oriented=run.strata.filter(x=>x.opponentBodyId===opponentBodyId&&x.spawnPair.join("|")===p&&x.orientation===orientation).flatMap(x=>x.matches);return {orientation,summary:focalSummary({...run,matches:oriented})};})};})};})};});
  const metrics=["winRate","survivalSeconds","damagePerLiveSecond","kosPerLiveMinute","shotsPerLiveMinute"] as const;const grand=Object.fromEntries(metrics.map(k=>[k,cells.reduce((s,c)=>s+(c.summary as any)[k],0)/cells.length]));const bodies=STAGE9B_BODY_IDS.map(id=>({id,...Object.fromEntries(metrics.map(k=>[k,cells.filter(c=>c.bodyId===id).reduce((s,c)=>s+(c.summary as any)[k],0)/4]))}));const loadouts=STAGE9B_LOADOUT_IDS.map(id=>({id,...Object.fromEntries(metrics.map(k=>[k,cells.filter(c=>c.loadoutId===id).reduce((s,c)=>s+(c.summary as any)[k],0)/4]))}));const interactions=cells.map(c=>({bodyId:c.bodyId,loadoutId:c.loadoutId,...Object.fromEntries(metrics.map(k=>[k,(c.summary as any)[k]-(bodies.find(x=>x.id===c.bodyId) as any)[k]-(loadouts.find(x=>x.id===c.loadoutId) as any)[k]+(grand as any)[k]]))}));const replaySeeds=[{bodyId:"light",loadoutId:"light-skirmisher",reason:"diagonal Light control"},{bodyId:"light",loadoutId:"assault-brawler",reason:"Assault loadout on least durable body"},{bodyId:"assault",loadoutId:"light-skirmisher",reason:"Light loadout on most durable body"},{bodyId:"heavy",loadoutId:"heavy-fire-support",reason:"diagonal Heavy spawn-sensitive control"},{bodyId:"assault",loadoutId:"assault-brawler",reason:"diagonal Assault control"}].map(x=>{const run=runs.find(r=>r.bodyId===x.bodyId&&r.loadoutId===x.loadoutId)!;const stratum=run.strata.find(s=>s.opponentBodyId==="assault"&&s.spawnPair.join("|")===STAGE9A_DUEL_PAIRS[0].join("|")&&s.orientation==="FOCAL_FIRST")!;return{...x,opponentBodyId:"assault",spawnPair:STAGE9A_DUEL_PAIRS[0],orientation:"FOCAL_FIRST",seed:stratum.seeds[0]};});return {schemaVersion:STAGE9B_SCHEMA,ownershipAudit:{bodyOwned:["chassis id/name/class","armor","structure","relativeSpeed","relativeTurnRate","heatCapacity","coolingPerSecond","equipmentCapacity","collisionRadius"],loadoutOwned:["equipment definitions and physical instances","weapon groups","damage","cooldown","base accuracy","range profile","weapon heat","attack mode","projectile speed","missile count"],globalRules:["accuracy and heat thresholds","movement/navigation/collision","targeting/search","match lifecycle","RNG and fixed timestep"],aiDerived:["engagement envelope","positioning objective","fire-control decisions"],ambiguousCoupled:["equipmentCapacity is body-owned loadout legality, but has no runtime combat effect; overloaded hybrids require explicit diagnostic-only validation exemption"]},design:{seedsPerOrientation:10,matchesPerOpponent:60,matchesPerSpecimen:240,totalMatches:runs.reduce((s,r)=>s+r.matches.length,0),spawnPairs:STAGE9A_DUEL_PAIRS},cells,mainEffects:{grand,bodies,loadouts},interactions,replaySeeds};}
export function stage9bRunEvidence(run:Stage9bCellRun){return run.matches.map(m=>({seed:m.seed,finishReason:m.finishReason,durationTicks:m.durationTicks,...(m.winnerId===undefined?{}:{winnerId:m.winnerId}),eventHash:m.eventHash,finalStateHash:m.finalStateHash,telemetryHash:m.telemetryHash,rngDrawCount:m.rngDrawCount}));}
export function stage9bHash(value:unknown){return canonicalSha256(value);}
