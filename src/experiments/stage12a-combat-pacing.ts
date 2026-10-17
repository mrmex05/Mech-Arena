import { distance, normalizeAngleRadians } from "../arena/geometry.js";
import { hashArenaDefinition } from "../arena/arena-hash.js";
import { normalizeArenaDefinition } from "../arena/normalization.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { BalancedTacticalMode } from "../domain/ai-state.js";
import type { CombatantState } from "../domain/combatant.js";
import { asId } from "../domain/ids.js";
import { MatchPhase, type MatchConfiguration } from "../domain/match.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";
import { mean, percentile } from "../reporting/statistics.js";

export const STAGE12A_SCHEMA = "stage12a-combat-pacing-v1";
export type Stage12aVariant = "BASELINE" | "HALF_DAMAGE" | "WIDE_SEPARATION";
const TICK_RATE = 60;
const MODES: readonly BalancedTacticalMode[] = ["FRONTAL_ENGAGEMENT", "ANGULAR_POSITIONING", "FACING_PRESERVATION", "RECOVER_REASSESS"];

const WIDE_SPAWNS = Object.freeze([
  [-55, 0], [-40, 40], [0, 40], [40, 40], [55, 0], [40, -40], [0, -40], [-40, -40],
] as const);

export function createStage12aConfiguration(seed: string, variant: Stage12aVariant): MatchConfiguration {
  const base = createStandardMatchConfiguration(seed);
  if (variant === "BASELINE") return base;
  if (variant === "HALF_DAMAGE") {
    const combatants = base.combatants.map((combatant) => ({
      ...combatant,
      equipment: combatant.equipment.map((item) => ({
        ...item,
        definition: item.definition.kind === "weapon" ? { ...item.definition, damage: (item.definition as any).damage * 0.5 } : item.definition,
      })),
    }));
    return { ...base, combatants, contentHashSha256: canonicalSha256({ schema: STAGE12A_SCHEMA, variant, productionContentHash: base.contentHashSha256, damageMultiplier: 0.5 }) };
  }
  const arena = normalizeArenaDefinition({
    ...base.arena,
    spawns: WIDE_SPAWNS.map(([x, y], index) => ({
      id: asId<"SpawnId">(`stage12a-spawn-${String(index + 1).padStart(2, "0")}`),
      position: { x, y }, facingRadians: Math.atan2(-y, -x), clearanceRadius: 3,
    })),
  });
  return { ...base, arena, arenaConfigurationHashSha256: hashArenaDefinition(arena), contentHashSha256: canonicalSha256({ schema: STAGE12A_SCHEMA, variant, productionContentHash: base.contentHashSha256, arena }) };
}

interface Episode { mode: BalancedTacticalMode; startTick: number; startPosition: {x:number;y:number}; startDistance?: number; startBearing?: number; targetId?: string; }
interface RecordRow {
  combatantId:string; buildId:string; liveTicks:number; translatingTicks:number; turningTicks:number; idleTicks:number;
  concurrentAttackerIntegral:number; multiAttackerTicks:number; peakAttackers:number; modeTicks:Record<BalancedTacticalMode,number>;
  modeTransitions:number; reassessments:number; targetSwitches:number; routeChanges:number; angularAttempts:number;
  meaningfulAngularManeuvers:number; disengagements:number; repositionings:number; facingTicks:Record<"FRONT"|"LEFT"|"RIGHT"|"REAR",number>; sideRearTicks:number; sideRearWindows15:number;
  firstDamageTick?:number; destructionTick?:number; episode?:Episode; nonFrontRun:number;
}
const modeCounts=()=>Object.fromEntries(MODES.map(m=>[m,0])) as Record<BalancedTacticalMode,number>;
const point=(c:CombatantState)=>c.position===undefined?undefined:{...c.position};
const bearing=(a:CombatantState,b:CombatantState|undefined)=>a.position!==undefined&&b?.position!==undefined?Math.atan2(a.position.y-b.position.y,a.position.x-b.position.x):undefined;

function finishEpisode(row:RecordRow,c:CombatantState,target:CombatantState|undefined,tick:number):void {
  const e=row.episode;if(e===undefined||c.position===undefined)return;
  const moved=distance(e.startPosition,c.position),duration=tick-e.startTick,endBearing=bearing(c,target);
  const angular=e.startBearing!==undefined&&endBearing!==undefined?Math.abs(normalizeAngleRadians(endBearing-e.startBearing)):0;
  if(e.mode==="ANGULAR_POSITIONING"&&duration>=15&&moved>=2&&angular>=Math.PI/8)row.meaningfulAngularManeuvers++;
  if(e.mode==="ANGULAR_POSITIONING"&&duration>=15&&moved>=3)row.repositionings++;
  if((e.mode==="FACING_PRESERVATION"||c.ai.positioningMode==="RETREAT")&&duration>=15&&e.startDistance!==undefined&&target?.position!==undefined&&distance(c.position,target.position)-e.startDistance>=3)row.disengagements++;
}

export function runStage12aMatch(seed:string,variant:Stage12aVariant){
  const match=initializeMatch(createStage12aConfiguration(seed,variant));
  const rows=new Map<string,RecordRow>(match.combatants.map(c=>[c.id,{combatantId:c.id,buildId:c.configuration.buildDefinitionId,liveTicks:0,translatingTicks:0,turningTicks:0,idleTicks:0,concurrentAttackerIntegral:0,multiAttackerTicks:0,peakAttackers:0,modeTicks:modeCounts(),modeTransitions:0,reassessments:0,targetSwitches:0,routeChanges:0,angularAttempts:0,meaningfulAngularManeuvers:0,disengagements:0,repositionings:0,facingTicks:{FRONT:0,LEFT:0,RIGHT:0,REAR:0},sideRearTicks:0,sideRearWindows15:0,nonFrontRun:0}]));
  let cursor=0,firstContactTick:number|undefined,firstDamageTick:number|undefined,firstEliminationTick:number|undefined;
  while(match.phase!==MatchPhase.FINISHED){
    const before=new Map(match.combatants.map(c=>[c.id,{p:point(c),f:c.facingRadians,mode:c.ai.tactical.mode,reassess:c.ai.tactical.reassessments,target:c.ai.currentTargetId,objective:c.ai.movementObjective===undefined?undefined:{...c.ai.movementObjective}}]));
    stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
    for(const c of match.combatants){const row=rows.get(c.id)!;if(c.lifecycle!=="ACTIVE")continue;row.liveTicks++;const prior=before.get(c.id)!;const moved=prior.p!==undefined&&c.position!==undefined?distance(prior.p,c.position):0,turned=prior.f!==undefined&&c.facingRadians!==undefined?Math.abs(normalizeAngleRadians(c.facingRadians-prior.f)):0;if(moved>1e-6)row.translatingTicks++;if(turned>1e-9)row.turningTicks++;if(moved<=1e-6&&turned<=1e-9)row.idleTicks++;row.modeTicks[c.ai.tactical.mode]++;row.reassessments+=Math.max(0,c.ai.tactical.reassessments-prior.reassess);if(prior.target!==undefined&&c.ai.currentTargetId!==undefined&&prior.target!==c.ai.currentTargetId)row.targetSwitches++;if(JSON.stringify(prior.objective)!==JSON.stringify(c.ai.movementObjective))row.routeChanges++;const target=match.combatants.find(x=>x.id===c.ai.currentTargetId),attackers=match.combatants.filter(x=>x.lifecycle==="ACTIVE"&&x.id!==c.id&&x.ai.currentTargetId===c.id).length;row.concurrentAttackerIntegral+=attackers;row.peakAttackers=Math.max(row.peakAttackers,attackers);if(attackers>=2)row.multiAttackerTicks++;
      if(prior.mode!==c.ai.tactical.mode){finishEpisode(row,c,target,match.tick);row.modeTransitions++;const startDistance=target?.position===undefined?undefined:distance(c.position!,target.position),startBearing=bearing(c,target);row.episode={mode:c.ai.tactical.mode,startTick:match.tick,startPosition:{...c.position!},...(startDistance===undefined?{}:{startDistance}),...(startBearing===undefined?{}:{startBearing}),...(target===undefined?{}:{targetId:target.id})};if(c.ai.tactical.mode==="ANGULAR_POSITIONING")row.angularAttempts++;}
      if(target?.position!==undefined&&c.position!==undefined&&c.facingRadians!==undefined){const signed=normalizeAngleRadians(Math.atan2(target.position.y-c.position.y,target.position.x-c.position.x)-c.facingRadians),error=Math.abs(signed),facing=error<Math.PI/4?"FRONT":error>=3*Math.PI/4?"REAR":signed>0?"LEFT":"RIGHT",nonFront=facing!=="FRONT";row.facingTicks[facing]++;if(nonFront){row.sideRearTicks++;row.nonFrontRun++;}else{if(row.nonFrontRun>=15)row.sideRearWindows15++;row.nonFrontRun=0;}}
    }
    for(;cursor<match.events.length;cursor++){const e=match.events[cursor]!,p=e.payload as any;if(e.type==="TARGET_SELECTED")firstContactTick??=e.tick;if(e.type==="ARMOR_DAMAGED"||e.type==="STRUCTURE_DAMAGED"){firstDamageTick??=e.tick;rows.get(p.targetId)!.firstDamageTick??=e.tick;}if(e.type==="MECH_DESTROYED"){firstEliminationTick??=e.tick;const row=rows.get(p.combatantId)!;row.destructionTick=e.tick;const c=match.combatants.find(x=>x.id===p.combatantId)!;finishEpisode(row,c,match.combatants.find(x=>x.id===c.ai.currentTargetId),match.tick);}}
  }
  for(const c of match.combatants){const row=rows.get(c.id)!;if(row.nonFrontRun>=15)row.sideRearWindows15++;if(c.lifecycle==="ACTIVE")finishEpisode(row,c,match.combatants.find(x=>x.id===c.ai.currentTargetId),match.tick);}
  const gameplay=finalizeHeadlessMatchResult(match),activeStart=match.activeStartTick??0;
  const diagnostic={schemaVersion:STAGE12A_SCHEMA,variant,seed,timing:{firstContactSeconds:firstContactTick===undefined?null:(firstContactTick-activeStart)/TICK_RATE,firstDamageSeconds:firstDamageTick===undefined?null:(firstDamageTick-activeStart)/TICK_RATE,firstEliminationSeconds:firstEliminationTick===undefined?null:(firstEliminationTick-activeStart)/TICK_RATE},combatants:[...rows.values()].map(({episode,nonFrontRun,firstDamageTick,destructionTick,...r})=>({...r,...(firstDamageTick===undefined?{}:{firstDamageTick}),...(destructionTick===undefined?{}:{destructionTick})}))};
  return{gameplay,diagnostic,diagnosticHash:canonicalSha256(diagnostic)};
}

function summarizeBuild(id:string,matches:readonly ReturnType<typeof runStage12aMatch>[]){const rs=matches.flatMap(m=>m.diagnostic.combatants.filter(r=>r.buildId===id).map(r=>({r,t:m.gameplay.telemetry.combatants.find(t=>t.combatantId===r.combatantId)!,winner:m.gameplay.winnerId}))),live=rs.reduce((s,x)=>s+x.r.liveTicks,0),early=rs.filter(x=>x.t.survivalSeconds<5).length,facingTotal=rs.reduce((s,x)=>s+Object.values(x.r.facingTicks).reduce((a,b)=>a+b,0),0);return{buildId:id,appearances:rs.length,wins:rs.filter(x=>x.winner===x.r.combatantId).length,meanSurvivalSeconds:mean(rs.map(x=>x.t.survivalSeconds)),medianSurvivalSeconds:percentile(rs.map(x=>x.t.survivalSeconds),.5),earlyEliminationRate:early/rs.length,damagePerLiveSecond:rs.reduce((s,x)=>s+x.t.damageDealt,0)/Math.max(1,live/TICK_RATE),damageTakenPerLiveSecond:rs.reduce((s,x)=>s+x.t.damageTaken,0)/Math.max(1,live/TICK_RATE),meanConcurrentAttackers:rs.reduce((s,x)=>s+x.r.concurrentAttackerIntegral,0)/Math.max(1,live),translationShare:rs.reduce((s,x)=>s+x.r.translatingTicks,0)/Math.max(1,live),turningShare:rs.reduce((s,x)=>s+x.r.turningTicks,0)/Math.max(1,live),idleShare:rs.reduce((s,x)=>s+x.r.idleTicks,0)/Math.max(1,live),tacticalDecisionsPerLiveMinute:rs.reduce((s,x)=>s+x.r.modeTransitions+x.r.targetSwitches+x.r.reassessments,0)/Math.max(1,live/TICK_RATE/60),meaningfulAngularManeuvers:rs.reduce((s,x)=>s+x.r.meaningfulAngularManeuvers,0),disengagements:rs.reduce((s,x)=>s+x.r.disengagements,0),repositionings:rs.reduce((s,x)=>s+x.r.repositionings,0),presentation:Object.fromEntries(["FRONT","LEFT","RIGHT","REAR"].map(f=>[f,rs.reduce((s,x)=>s+x.r.facingTicks[f as keyof typeof x.r.facingTicks],0)/Math.max(1,facingTotal)])),sideRearExposure:rs.reduce((s,x)=>s+x.r.sideRearTicks,0)/Math.max(1,facingTotal),sideRearWindows15:rs.reduce((s,x)=>s+x.r.sideRearWindows15,0),angularAttempts:rs.reduce((s,x)=>s+x.r.angularAttempts,0),targetSwitches:rs.reduce((s,x)=>s+x.r.targetSwitches,0),reassessments:rs.reduce((s,x)=>s+x.r.reassessments,0),routeChanges:rs.reduce((s,x)=>s+x.r.routeChanges,0),heatGenerated:rs.reduce((s,x)=>s+x.t.heatGenerated,0),averageHeat:rs.reduce((s,x)=>s+x.t.heatIntegral,0)/Math.max(1,rs.reduce((s,x)=>s+x.t.heatSamples,0)),heatCriticalShare:rs.reduce((s,x)=>s+x.t.heatStateTicks.CRITICAL,0)/Math.max(1,live),volleys:rs.reduce((s,x)=>s+x.t.volleys,0)};}

export function aggregateStage12a(variant:Stage12aVariant,matches:readonly ReturnType<typeof runStage12aMatch>[]){const buildIds=[...new Set(matches.flatMap(m=>m.diagnostic.combatants.map(c=>c.buildId)))].sort(),durations=matches.map(m=>m.gameplay.durationSeconds),timing=(key:keyof typeof matches[number]["diagnostic"]["timing"])=>matches.flatMap(m=>m.diagnostic.timing[key]===null?[]:[m.diagnostic.timing[key] as number]),maneuvers=(m:typeof matches[number])=>m.diagnostic.combatants.reduce((s,c)=>s+c.meaningfulAngularManeuvers+c.repositionings,0),byManeuver=[...matches].sort((a,b)=>maneuvers(b)-maneuvers(a)||a.gameplay.seed.localeCompare(b.gameplay.seed)),byElimination=[...matches].filter(m=>m.diagnostic.timing.firstEliminationSeconds!==null).sort((a,b)=>a.diagnostic.timing.firstEliminationSeconds!-b.diagnostic.timing.firstEliminationSeconds!||a.gameplay.seed.localeCompare(b.gameplay.seed));const deterministic={schemaVersion:STAGE12A_SCHEMA,variant,count:matches.length,seedRange:[matches[0]!.gameplay.seed,matches.at(-1)!.gameplay.seed],representativeSeeds:{earliestElimination:byElimination[0]?.gameplay.seed??null,strongestMeasuredManeuver:byManeuver[0]?.gameplay.seed??null},outcomes:{victories:matches.filter(m=>m.gameplay.finishReason==="COMBAT_VICTORY").length,zeroSurvivor:matches.filter(m=>m.gameplay.finishReason==="ZERO_SURVIVOR").length,timeouts:matches.filter(m=>m.gameplay.finishReason==="HARD_TIMEOUT").length,duration:{mean:mean(durations),median:percentile(durations,.5),p90:percentile(durations,.9),maximum:Math.max(...durations)}},opening:{firstContactMean:mean(timing("firstContactSeconds")),firstDamageMean:mean(timing("firstDamageSeconds")),firstEliminationMean:mean(timing("firstEliminationSeconds"))},builds:buildIds.map(id=>summarizeBuild(id,matches)),matches:matches.map(m=>({seed:m.gameplay.seed,eventHash:m.gameplay.eventHash,finalStateHash:m.gameplay.finalStateHash,telemetryHash:m.gameplay.telemetryHash,rngDrawCount:m.gameplay.rngDrawCount,diagnosticHash:m.diagnosticHash,durationSeconds:m.gameplay.durationSeconds,finishReason:m.gameplay.finishReason,...m.diagnostic.timing,maneuvers:maneuvers(m),tacticalTransitions:m.diagnostic.combatants.reduce((s,c)=>s+c.modeTransitions,0),targetSwitches:m.diagnostic.combatants.reduce((s,c)=>s+c.targetSwitches,0),reassessments:m.diagnostic.combatants.reduce((s,c)=>s+c.reassessments,0),...(m.gameplay.winnerId===undefined?{}:{winnerId:m.gameplay.winnerId})}))};return{deterministic,analysisHash:canonicalSha256(deterministic)};}
