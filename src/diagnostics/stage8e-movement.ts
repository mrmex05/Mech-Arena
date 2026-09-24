import { canAdvanceToNextWaypoint, maximumSpeed, shortestSignedAngleDifference, turnToward } from "../arena/movement.js";
import { centeredBounds, circleOverlapsRectangle, circleWithinBounds, distance, GEOMETRY_EPSILON } from "../arena/geometry.js";
import { expandRectangle, positionValidForRadius, segmentClearForRadius } from "../arena/path-clearance.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { CombatantState } from "../domain/combatant.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";
import { percentile } from "../reporting/statistics.js";

export const STAGE8E_DIAGNOSTIC_SCHEMA = "stage8e-movement-diagnostic-v1";
export type BlockageAttribution = "OBJECTIVE_ROUTE_CHANGE" | "ARENA_BOUNDARY" | "STATIC_GEOMETRY" | "WAYPOINT_EXECUTION" | "CONGESTION" | "LIVE_COMBATANT" | "INSUFFICIENT_PROGRESS" | "UNKNOWN";
export type MovementMode = "SEARCH" | "ENGAGEMENT_POSITIONING" | "ORDINARY_OBJECTIVE";
const PRECEDENCE: readonly BlockageAttribution[] = ["OBJECTIVE_ROUTE_CHANGE","ARENA_BOUNDARY","STATIC_GEOMETRY","WAYPOINT_EXECUTION","CONGESTION","LIVE_COMBATANT","INSUFFICIENT_PROGRESS","UNKNOWN"];

interface Snapshot { position:Vector2|undefined; facing:number; lifecycle:string; objective:Vector2|undefined; waypoint:Vector2|undefined; waypointIndex:number; pathLength:number; route:string; status:string|undefined; blocked:number; replans:number; target:string|undefined; searching:boolean; }
interface WorkingInterval { startTick:number; endTick:number; startPosition:Vector2; endPosition:Vector2; objective:Vector2|undefined; waypoint:Vector2|undefined; waypointIndex:number; distanceToWaypoint:number; mode:MovementMode; targetId:string|undefined; causes:Record<string,number>; secondary:Set<string>; nearbyMaximum:number; nearest:number; replanCount:number; sameRouteReplans:number; commandedDistance:number; displacement:number; obstacleIds:Set<string>; gateInvolved:boolean; routeChanged:boolean; }

const copy=(p:Vector2|undefined)=>p===undefined?undefined:{x:p.x,y:p.y};
const route=(c:CombatantState)=>JSON.stringify(c.navigation?.path??[]);
const objectiveSame=(a:Vector2|undefined,b:Vector2|undefined)=>a===undefined&&b===undefined||a!==undefined&&b!==undefined&&a.x===b.x&&a.y===b.y;
function snap(c:CombatantState):Snapshot {const n=c.navigation;return {position:copy(c.position),facing:c.facingRadians??0,lifecycle:c.lifecycle,objective:copy(n?.objective),waypoint:copy(n?.path[n.waypointIndex]),waypointIndex:n?.waypointIndex??-1,pathLength:n?.path.length??0,route:route(c),status:n?.status,blocked:n?.diagnostics.blockedTicks??0,replans:n?.diagnostics.replans??0,target:c.ai.currentTargetId,searching:c.ai.search!==undefined};}
function modeOf(s:Snapshot):MovementMode{return s.searching?"SEARCH":s.target!==undefined?"ENGAGEMENT_POSITIONING":"ORDINARY_OBJECTIVE";}
function nearby(match:MatchState,c:CombatantState,position:Vector2){let count=0,nearest=Number.POSITIVE_INFINITY;for(const other of match.combatants)if(other.id!==c.id&&other.lifecycle==="ACTIVE"&&other.position!==undefined){const d=distance(position,other.position);nearest=Math.min(nearest,d);const threshold=c.configuration.chassis.collisionRadius+other.configuration.chassis.collisionRadius+MOVEMENT_CONFIG.localAvoidanceClearance;if(d<threshold)count++;}return {count,nearest:Number.isFinite(nearest)?nearest:0};}
function rawCandidate(match:MatchState,c:CombatantState,s:Snapshot){if(s.position===undefined||s.waypoint===undefined)return undefined;const dx=s.waypoint.x-s.position.x,dy=s.waypoint.y-s.position.y,d=Math.hypot(dx,dy);if(d<=GEOMETRY_EPSILON)return s.position;const desired=Math.atan2(dy,dx),facing=turnToward(s.facing,desired,c.configuration.chassis.relativeTurnRate*MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint/match.configuration.rules.tickRate);if(Math.abs(shortestSignedAngleDifference(facing,desired))>MOVEMENT_CONFIG.headingMoveThresholdRadians)return s.position;const step=Math.min(maximumSpeed(c)/match.configuration.rules.tickRate,d);return {x:s.position.x+Math.cos(facing)*step,y:s.position.y+Math.sin(facing)*step};}
function obstacleEvidence(match:MatchState,c:CombatantState,start:Vector2,candidate:Vector2){const radius=c.configuration.chassis.collisionRadius;return match.configuration.arena.obstacles.filter(o=>circleOverlapsRectangle(candidate,radius,o)||!segmentClearForRadius({...match.configuration.arena,obstacles:[o]},start,candidate,radius)).map(o=>o.id);}
function classify(match:MatchState,c:CombatantState,b:Snapshot,a:Snapshot){const secondary:string[]=[],candidate=rawCandidate(match,c,b),radius=c.configuration.chassis.collisionRadius,n=nearby(match,c,b.position!);let obstacleIds:string[]=[];const objectiveChanged=!objectiveSame(b.objective,a.objective),routeChanged=b.route!==a.route,replanned=a.replans>b.replans;
  if(objectiveChanged||(routeChanged&&!replanned))return {cause:"OBJECTIVE_ROUTE_CHANGE" as const,secondary,n,obstacleIds,gate:false,routeChanged};
  if(candidate!==undefined&&!circleWithinBounds(candidate,radius,centeredBounds(match.configuration.arena.width,match.configuration.arena.height)))return {cause:"ARENA_BOUNDARY" as const,secondary,n,obstacleIds,gate:false,routeChanged};
  if(candidate!==undefined&&b.position!==undefined){obstacleIds=obstacleEvidence(match,c,b.position,candidate);if(obstacleIds.length>0)return {cause:"STATIC_GEOMETRY" as const,secondary,n,obstacleIds,gate:false,routeChanged};}
  const nav=c.navigation,next=nav?.path[(b.waypointIndex<0?0:b.waypointIndex)+1],within=b.position!==undefined&&b.waypoint!==undefined&&distance(b.position,b.waypoint)<=MOVEMENT_CONFIG.waypointTolerance,gate=within&&next!==undefined&&!canAdvanceToNextWaypoint(match.configuration.arena,b.position!,next,radius);
  if(gate)return {cause:"WAYPOINT_EXECUTION" as const,secondary:["STAGE8D_CLEARANCE_GATE"],n,obstacleIds,gate:true,routeChanged};
  if(n.count>=2)return {cause:"CONGESTION" as const,secondary:["MULTIPLE_NEARBY_COMBATANTS"],n,obstacleIds,gate:false,routeChanged};
  if(n.count===1)return {cause:"LIVE_COMBATANT" as const,secondary:["NEARBY_COMBATANT"],n,obstacleIds,gate:false,routeChanged};
  if(candidate!==undefined&&b.position!==undefined&&distance(candidate,b.position)<=GEOMETRY_EPSILON&&b.waypoint!==undefined&&distance(b.position,b.waypoint)>MOVEMENT_CONFIG.waypointTolerance)secondary.push("TURNING_IN_PLACE");
  if(replanned)secondary.push(b.route===a.route?"REPEATED_REPLAN_SAME_ROUTE":"CHANGED_ROUTE_REPLAN");
  return {cause:"INSUFFICIENT_PROGRESS" as const,secondary,n,obstacleIds,gate:false,routeChanged};
}
function primary(causes:Record<string,number>):BlockageAttribution{return [...PRECEDENCE].sort((a,b)=>(causes[b]??0)-(causes[a]??0)||PRECEDENCE.indexOf(a)-PRECEDENCE.indexOf(b))[0]!;}
function finishInterval(w:WorkingInterval,outcome:string){return {startTick:w.startTick,endTick:w.endTick,durationTicks:w.endTick-w.startTick+1,primaryCause:primary(w.causes),causeTicks:w.causes,secondaryEvidence:[...w.secondary].sort(),startPosition:w.startPosition,endPosition:w.endPosition,...(w.objective===undefined?{}:{objective:w.objective}),...(w.waypoint===undefined?{}:{activeWaypoint:w.waypoint}),waypointIndex:w.waypointIndex,distanceToWaypointAtStart:w.distanceToWaypoint,mode:w.mode,...(w.targetId===undefined?{}:{targetId:w.targetId}),nearbyLiveCombatantMaximum:w.nearbyMaximum,nearestLiveCombatantDistance:Number.isFinite(w.nearest)?w.nearest:0,replanCount:w.replanCount,sameRouteReplans:w.sameRouteReplans,routeChanged:w.routeChanged,stage8dGateInvolved:w.gateInvolved,obstacleIds:[...w.obstacleIds].sort(),commandedDistance:w.commandedDistance,actualDisplacement:w.displacement,outcome};}
function blankCombatant(c:CombatantState){return {combatantId:c.id,buildId:c.configuration.buildDefinitionId,spawnId:c.spawnId!,collisionRadius:c.configuration.chassis.collisionRadius,liveTicks:0,movementCommandedTicks:0,commandedDistance:0,actualDisplacement:0,blockedTicks:0,replans:0,recoveries:0,usefulReplans:0,pendingReplans:0,pathFailures:0,modeTicks:{SEARCH:0,ENGAGEMENT_POSITIONING:0,ORDINARY_OBJECTIVE:0} as Record<MovementMode,number>,modeBlocked:{SEARCH:0,ENGAGEMENT_POSITIONING:0,ORDINARY_OBJECTIVE:0} as Record<MovementMode,number>,causeTicks:{} as Record<string,number>,secondaryTicks:{} as Record<string,number>,intervals:[] as any[],working:undefined as WorkingInterval|undefined};}

export function runStage8EDiagnosticMatch(seed:string){
  const match=initializeMatch(createStandardMatchConfiguration(seed));
  const initialDraws=match.rngDrawCount;
  const records=new Map(match.combatants.map(c=>[c.id,blankCombatant(c)]));
  while(match.phase!==MatchPhase.FINISHED){
    const before=new Map(match.combatants.map(c=>[c.id,snap(c)]));
    stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
    for(const c of match.combatants){
      const b=before.get(c.id)!,a=snap(c),r=records.get(c.id)!;
      if(b.lifecycle!=="ACTIVE"||b.position===undefined)continue;
      r.liveTicks++;
      const commanded=b.status==="MOVING"&&b.objective!==undefined,mode=modeOf(b);
      if(commanded){r.movementCommandedTicks++;r.modeTicks[mode]++;r.commandedDistance+=maximumSpeed(c)/match.configuration.rules.tickRate;}
      const moved=a.position===undefined?0:distance(b.position,a.position);
      r.actualDisplacement+=moved;
      if(r.pendingReplans>0&&moved>=MOVEMENT_CONFIG.blockedProgressEpsilon){r.usefulReplans+=r.pendingReplans;r.pendingReplans=0;}
      const replanDelta=Math.max(0,a.replans-b.replans);
      r.replans+=replanDelta;r.recoveries+=replanDelta;r.pendingReplans+=replanDelta;
      if(replanDelta>0&&r.working!==undefined){r.working.replanCount+=replanDelta;r.working.routeChanged||=b.route!==a.route;if(b.route===a.route)r.working.sameRouteReplans+=replanDelta;}
      const blocked=(c.navigation?.consecutiveBlockedTicks??0)>0;
      if(blocked){
        r.blockedTicks++;r.modeBlocked[mode]++;
        const e=classify(match,c,b,a);r.causeTicks[e.cause]=(r.causeTicks[e.cause]??0)+1;for(const item of e.secondary)r.secondaryTicks[item]=(r.secondaryTicks[item]??0)+1;
        if(r.working===undefined)r.working={startTick:match.tick,endTick:match.tick,startPosition:{...b.position},endPosition:copy(a.position)!,objective:b.objective,waypoint:b.waypoint,waypointIndex:b.waypointIndex,distanceToWaypoint:b.waypoint===undefined?0:distance(b.position,b.waypoint),mode,targetId:b.target,causes:{},secondary:new Set(),nearbyMaximum:0,nearest:Number.POSITIVE_INFINITY,replanCount:0,sameRouteReplans:0,commandedDistance:0,displacement:0,obstacleIds:new Set(),gateInvolved:false,routeChanged:false};
        const w=r.working!;
        w.endTick=match.tick;w.endPosition=copy(a.position)!;w.causes[e.cause]=(w.causes[e.cause]??0)+1;
        e.secondary.forEach(x=>w.secondary.add(x));e.obstacleIds.forEach(x=>w.obstacleIds.add(x));
        w.nearbyMaximum=Math.max(w.nearbyMaximum,e.n.count);w.nearest=Math.min(w.nearest,e.n.nearest);
        w.commandedDistance+=commanded?maximumSpeed(c)/match.configuration.rules.tickRate:0;w.displacement+=moved;w.gateInvolved||=e.gate;w.routeChanged||=e.routeChanged;
      }else if(r.working!==undefined){
        const w=r.working;
        const outcome=w.replanCount>0?"ENDED_AFTER_REPLAN":!objectiveSame(b.objective,a.objective)||b.route!==a.route?"OBJECTIVE_OR_ROUTE_CHANGED":a.lifecycle!=="ACTIVE"?"DESTRUCTION_OR_FINISH":w.nearbyMaximum>0?"ENDED_AFTER_AVOIDANCE":"ENDED_NATURALLY";
        r.intervals.push(finishInterval(w,outcome));r.working=undefined;
      }
    }
  }
  for(const r of records.values())if(r.working!==undefined){r.intervals.push(finishInterval(r.working,"MATCH_FINISH"));r.working=undefined;}
  const gameplay=finalizeHeadlessMatchResult(match);const diagnostic={schemaVersion:STAGE8E_DIAGNOSTIC_SCHEMA,seed,combatants:[...records.values()].map(({working,...r})=>r)};return {gameplay,diagnostic,diagnosticHash:canonicalSha256(diagnostic),rngDrawsAddedByDiagnostics:match.rngDrawCount-gameplay.rngDrawCount,initialDraws};}

function rate(value:number,exposure:number){return exposure===0?0:value/exposure*1000;}
function summarizeGroup(id:string,combatants:any[]){
  const intervals=combatants.flatMap(c=>c.intervals),durations=intervals.map((i:any)=>i.durationTicks);
  const liveTicks=combatants.reduce((n,c)=>n+c.liveTicks,0),commanded=combatants.reduce((n,c)=>n+c.movementCommandedTicks,0),blocked=combatants.reduce((n,c)=>n+c.blockedTicks,0),replans=combatants.reduce((n,c)=>n+c.replans,0);
  const actualDisplacement=combatants.reduce((n,c)=>n+c.actualDisplacement,0),commandedDistance=combatants.reduce((n,c)=>n+c.commandedDistance,0);
  const causeTicks={} as Record<string,number>,secondaryTicks={} as Record<string,number>,modeTicks={SEARCH:0,ENGAGEMENT_POSITIONING:0,ORDINARY_OBJECTIVE:0} as Record<string,number>,modeBlocked={SEARCH:0,ENGAGEMENT_POSITIONING:0,ORDINARY_OBJECTIVE:0} as Record<string,number>;
  for(const c of combatants){for(const [k,v] of Object.entries(c.causeTicks) as [string,number][])causeTicks[k]=(causeTicks[k]??0)+v;for(const [k,v] of Object.entries(c.secondaryTicks) as [string,number][])secondaryTicks[k]=(secondaryTicks[k]??0)+v;for(const k of Object.keys(modeTicks)){modeTicks[k]+=c.modeTicks[k]??0;modeBlocked[k]+=c.modeBlocked[k]??0;}}
  return {id,combatants:combatants.length,liveTicks,movementCommandedTicks:commanded,blockedTicks:blocked,blockedPer1000LiveTicks:rate(blocked,liveTicks),blockedPer1000CommandedTicks:rate(blocked,commanded),intervals:intervals.length,intervalsPer1000CommandedTicks:rate(intervals.length,commanded),replans,replansPer1000CommandedTicks:rate(replans,commanded),recoveries:replans,recoveriesPer1000CommandedTicks:rate(replans,commanded),commandedDistance,actualDisplacement,usefulDisplacementRatio:commandedDistance===0?0:actualDisplacement/commandedDistance,causeTicks,secondaryTicks,modeTicks,modeBlocked,intervalDuration:{mean:durations.length===0?0:durations.reduce((a:number,b:number)=>a+b,0)/durations.length,median:percentile(durations,.5),p90:percentile(durations,.9),p95:percentile(durations,.95),p99:percentile(durations,.99),maximum:durations.length===0?0:Math.max(...durations)}};
}

export function aggregateStage8EDiagnostics(matches:readonly ReturnType<typeof runStage8EDiagnosticMatch>[]){const all=matches.flatMap(m=>m.diagnostic.combatants),buildIds=[...new Set(all.map(c=>c.buildId))].sort(),radii=[...new Set(all.map(c=>c.collisionRadius))].sort((a,b)=>a-b),intervals=all.flatMap(c=>c.intervals.map((i:any)=>({...i,seed:(matches.find(m=>m.diagnostic.combatants.includes(c)))!.gameplay.seed,combatantId:c.combatantId,buildId:c.buildId,spawnId:c.spawnId,collisionRadius:c.collisionRadius}))).sort((a,b)=>a.seed.localeCompare(b.seed)||a.combatantId.localeCompare(b.combatantId)||a.startTick-b.startTick);const bySeed=matches.map(m=>{const c=m.diagnostic.combatants;return {seed:m.gameplay.seed,eventHash:m.gameplay.eventHash,finalStateHash:m.gameplay.finalStateHash,telemetryHash:m.gameplay.telemetryHash,rngDrawCount:m.gameplay.rngDrawCount,diagnosticHash:m.diagnosticHash,blockedTicks:c.reduce((n,x)=>n+x.blockedTicks,0),commandedTicks:c.reduce((n,x)=>n+x.movementCommandedTicks,0),replans:c.reduce((n,x)=>n+x.replans,0),intervals:c.reduce((n,x)=>n+x.intervals.length,0),maximumInterval:Math.max(0,...c.flatMap(x=>x.intervals.map((i:any)=>i.durationTicks))),normalizedBlockedRate:rate(c.reduce((n,x)=>n+x.blockedTicks,0),c.reduce((n,x)=>n+x.movementCommandedTicks,0))};});const best=(key:keyof typeof bySeed[number],highest=true)=>[...bySeed].sort((a,b)=>(highest?(b[key] as number)-(a[key] as number):(a[key] as number)-(b[key] as number))||a.seed.localeCompare(b.seed))[0];const strongest=(predicate:(i:any)=>boolean)=>[...intervals].filter(predicate).sort((a,b)=>b.durationTicks-a.durationTicks||a.seed.localeCompare(b.seed))[0]??null;const sameRoute=intervals.reduce((n,i)=>n+i.sameRouteReplans,0),totalReplans=all.reduce((n,c)=>n+c.replans,0);const deterministic={schemaVersion:STAGE8E_DIAGNOSTIC_SCHEMA,matchCount:matches.length,builds:buildIds.map(id=>summarizeGroup(id,all.filter(c=>c.buildId===id))),collisionRadii:radii.map(radius=>summarizeGroup(String(radius),all.filter(c=>c.collisionRadius===radius))),overall:summarizeGroup("all",all),replans:{total:totalReplans,sameRoute,changedRoute:totalReplans-sameRoute,usefulSubsequentDisplacement:all.reduce((n,c)=>n+c.usefulReplans,0),unresolvedAtFinish:all.reduce((n,c)=>n+c.pendingReplans,0)},outlierSeeds:{mostBlocked:best("blockedTicks"),highestNormalizedRate:best("normalizedBlockedRate"),mostReplans:best("replans"),longestInterval:best("maximumInterval"),strongestStatic:strongest(i=>i.primaryCause==="STATIC_GEOMETRY"),strongestLive:strongest(i=>i.primaryCause==="LIVE_COMBATANT"||i.primaryCause==="CONGESTION"),strongestSearch:strongest(i=>i.mode==="SEARCH"),strongestEngagement:strongest(i=>i.mode==="ENGAGEMENT_POSITIONING")},matches:bySeed,intervals};return {deterministic,diagnosticHash:canonicalSha256(deterministic)};}
