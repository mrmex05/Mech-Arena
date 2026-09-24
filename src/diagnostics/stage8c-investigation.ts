import { MOVEMENT_CONFIG } from "../content/movement.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { initializeMatch } from "../core/initialize-match.js";
import { hashFinalState } from "../core/snapshots.js";
import { stepMatch } from "../core/step-match.js";
import type { CombatantState } from "../domain/combatant.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { hashEventStream } from "../events/event-serialization.js";
import { finalizeTelemetry, hashFinalTelemetry } from "../telemetry/accumulator.js";
import { centeredBounds, circleOverlapsRectangle, circleWithinBounds, distance } from "../arena/geometry.js";
import { maximumSpeed } from "../arena/movement.js";
import { expandRectangle, segmentClearForRadius } from "../arena/path-clearance.js";

export type BlockageCause = "STATIC_GEOMETRY"|"ARENA_BOUNDARY"|"LIVE_COMBATANT_PROXIMITY"|"INSUFFICIENT_PROGRESS"|"REPEATED_REPLAN_SAME_ROUTE"|"OTHER_UNKNOWN";
const point=(value:Vector2|undefined)=>value===undefined?undefined:{x:value.x,y:value.y};
const route=(c:CombatantState)=>c.navigation?.path.map(point)??[];
const signature=(c:CombatantState)=>JSON.stringify(route(c));
function obstruction(match:MatchState,c:CombatantState):BlockageCause {
  const navigation=c.navigation,position=c.position;if(navigation?.status!=="MOVING"||position===undefined)return "OTHER_UNKNOWN";
  const waypoint=navigation.path[navigation.waypointIndex];if(waypoint===undefined)return "OTHER_UNKNOWN";
  const d=distance(position,waypoint);if(d===0)return "INSUFFICIENT_PROGRESS";
  const step=Math.min(maximumSpeed(c)/match.configuration.rules.tickRate,d),candidate={x:position.x+(waypoint.x-position.x)/d*step,y:position.y+(waypoint.y-position.y)/d*step},radius=c.configuration.chassis.collisionRadius;
  if(!circleWithinBounds(candidate,radius,centeredBounds(match.configuration.arena.width,match.configuration.arena.height)))return "ARENA_BOUNDARY";
  if(match.configuration.arena.obstacles.some(o=>circleOverlapsRectangle(candidate,radius,o))||!segmentClearForRadius(match.configuration.arena,position,candidate,radius))return "STATIC_GEOMETRY";
  const nearby=match.combatants.some(o=>o.id!==c.id&&o.lifecycle==="ACTIVE"&&o.position!==undefined&&distance(position,o.position)<radius+o.configuration.chassis.collisionRadius+MOVEMENT_CONFIG.localAvoidanceClearance);
  return nearby?"LIVE_COMBATANT_PROXIMITY":"INSUFFICIENT_PROGRESS";
}

export function investigateSeed(seed:string,focusIds:readonly string[]=[]){
  const match=initializeMatch(createStandardMatchConfiguration(seed)),focus=new Set(focusIds),records=new Map<string,any>(),timeline:any[]=[];
  const ensure=(c:CombatantState)=>{let r=records.get(c.id);if(r===undefined){r={combatantId:c.id,spawnId:c.spawnId,searchEpisodes:[],blockedBy:{} as Record<string,number>,blockedIntervals:[],replans:[],separationProximityTicks:0,minimumEnemyDistance:Number.POSITIVE_INFINITY,commandedDistance:0,actualDistance:0,searchStartPosition:undefined,lastPosition:point(c.position),interval:undefined,perceptionOpportunities:0};records.set(c.id,r);}return r;};
  while(match.phase!==MatchPhase.FINISHED){
    const beforeEvents=match.events.length,before=new Map(match.combatants.map(c=>[c.id,{position:point(c.position),blocked:c.navigation?.diagnostics.blockedTicks??0,replans:c.navigation?.diagnostics.replans??0,route:signature(c),waypointIndex:c.navigation?.waypointIndex??-1}]));
    stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
    for(const event of match.events.slice(beforeEvents)){const p=event.payload as any;if(["MECH_DESTROYED","TARGET_LOST","TARGET_SELECTED","SEARCH_STARTED","SEARCH_OBJECTIVE_SELECTED","SEARCH_OBJECTIVE_REACHED","SEARCH_ENDED","MATCH_FINISHED"].includes(event.type))timeline.push({tick:match.tick,type:event.type,payload:p});if(event.type==="SEARCH_STARTED"){const c=match.combatants.find(x=>x.id===p.combatantId)!;const r=ensure(c);r.searchStartPosition=point(c.position);r.searchEpisodes.push({startTick:match.tick,enemyCount:p.enemyCount,objectives:[]});}if(event.type==="SEARCH_OBJECTIVE_SELECTED"){const c=match.combatants.find(x=>x.id===p.combatantId)!;const r=ensure(c),episode=r.searchEpisodes.at(-1);episode?.objectives.push({selectionTick:match.tick,objective:p.objective,cursor:p.objectiveCursor,position:point(c.position),distance:distance(c.position!,p.objective),path:route(c)});}}
    const active=match.combatants.filter(c=>c.lifecycle==="ACTIVE"&&c.position!==undefined);
    for(const c of active){if(c.ai.search===undefined)continue;const r=ensure(c),b=before.get(c.id)!;if(c.activationTick!==undefined&&(match.tick-c.activationTick)%match.configuration.rules.aiDecisionIntervalTicks===0)r.perceptionOpportunities++;const moved=b.position===undefined?0:distance(b.position,c.position!);r.actualDistance+=moved;if(c.navigation?.status==="MOVING")r.commandedDistance+=maximumSpeed(c)/match.configuration.rules.tickRate;for(const other of active)if(other.id!==c.id){const d=distance(c.position!,other.position!);r.minimumEnemyDistance=Math.min(r.minimumEnemyDistance,d);if(d<c.configuration.chassis.collisionRadius+other.configuration.chassis.collisionRadius+MOVEMENT_CONFIG.localAvoidanceClearance)r.separationProximityTicks++;}
      const blocked=(c.navigation?.diagnostics.blockedTicks??0)>b.blocked;if(blocked){const cause=obstruction(match,c);r.blockedBy[cause]=(r.blockedBy[cause]??0)+1;if(r.interval===undefined)r.interval={startTick:match.tick,endTick:match.tick,cause,startPosition:point(c.position),endPosition:point(c.position),ticks:1};else if(r.interval.cause===cause){r.interval.endTick=match.tick;r.interval.endPosition=point(c.position);r.interval.ticks++;}else{r.blockedIntervals.push(r.interval);r.interval={startTick:match.tick,endTick:match.tick,cause,startPosition:point(c.position),endPosition:point(c.position),ticks:1};}}else if(r.interval!==undefined){r.blockedIntervals.push(r.interval);r.interval=undefined;}
      const replans=(c.navigation?.diagnostics.replans??0)-b.replans;if(replans>0)r.replans.push({tick:match.tick,position:point(c.position),objective:point(c.navigation?.objective),waypoint:point(c.navigation?.path[c.navigation.waypointIndex]),path:route(c),sameRoute:b.route===signature(c),waypointIndexBefore:b.waypointIndex});r.lastPosition=point(c.position);
    }
  }
  const telemetry=finalizeTelemetry(match);for(const r of records.values()){if(r.interval!==undefined)r.blockedIntervals.push(r.interval);delete r.interval;const c=match.combatants.find(x=>x.id===r.combatantId)!;r.finalPosition=point(c.position);r.netSearchDisplacement=r.searchStartPosition===undefined?0:distance(r.searchStartPosition,c.position!);r.repeatedSameRouteReplans=r.replans.filter((x:any)=>x.sameRoute).length;r.blockedIntervalCount=r.blockedIntervals.length;r.longestBlockedInterval=Math.max(0,...r.blockedIntervals.map((x:any)=>x.ticks));if(!Number.isFinite(r.minimumEnemyDistance))r.minimumEnemyDistance=0;}
  return {seed,finishReason:match.telemetry.finishReason,durationTicks:telemetry.durationTicks,rngDrawCount:match.rngDrawCount,eventHash:hashEventStream(match.events),finalStateHash:hashFinalState(match),telemetryHash:hashFinalTelemetry(telemetry),timeline,combatants:[...records.values()].filter(r=>focus.size===0||focus.has(r.combatantId))};
}

export function investigationText(report:any):string {const lines=[`Stage 8C diagnostic: ${report.seed}`,`Result: ${report.finishReason} at tick ${report.durationTicks}; RNG ${report.rngDrawCount}`,`Hashes: event ${report.eventHash}; final ${report.finalStateHash}; telemetry ${report.telemetryHash}`,"","Focused combatants:"];for(const c of report.combatants){lines.push(`  ${c.combatantId} (${c.spawnId}): commanded ${c.commandedDistance.toFixed(2)}, actual ${c.actualDistance.toFixed(2)}, net-search ${c.netSearchDisplacement.toFixed(2)}, min-enemy ${c.minimumEnemyDistance.toFixed(2)}, blocked ${JSON.stringify(c.blockedBy)}, replans ${c.replans.length} (${c.repeatedSameRouteReplans} same-route)`);for(const e of c.searchEpisodes)for(const o of e.objectives)lines.push(`    search ${e.startTick}, objective ${o.selectionTick} (${o.objective.x},${o.objective.y}), selected at (${o.position.x.toFixed(3)},${o.position.y.toFixed(3)}), path ${JSON.stringify(o.path)}`);if(c.replans.length>0)lines.push(`    replan range ${c.replans[0].tick}-${c.replans.at(-1).tick}; final position ${JSON.stringify(c.finalPosition)}; final path ${JSON.stringify(c.replans.at(-1).path)}`);}lines.push("","Timeline:",...report.timeline.filter((x:any)=>x.type==="MECH_DESTROYED"||x.type==="TARGET_LOST"||x.type.startsWith("SEARCH")||x.type==="MATCH_FINISHED").map((x:any)=>`  ${x.tick}: ${x.type} ${JSON.stringify(x.payload)}`));return lines.join("\n");}
