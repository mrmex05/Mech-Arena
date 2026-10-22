import {distance} from "../arena/geometry.js";
import {hasDirectLineOfSight} from "../arena/line-of-sight.js";
import {findPath} from "../arena/pathfinding.js";
import {validateArenaDefinition} from "../arena/validation.js";
import {evaluateWeaponGroup} from "../combat/firing.js";
import {canonicalSha256} from "../core/hashes.js";
import {initializeMatch} from "../core/initialize-match.js";
import {stepMatch} from "../core/step-match.js";
import {MatchPhase} from "../domain/match.js";
import {finalizeHeadlessMatchResult} from "../headless/single-match.js";
import {mean} from "../reporting/statistics.js";
import {createStage13cConfiguration,STAGE13C_ARENA,STAGE13C_INNER_SPAWN_ARENA} from "./stage13c-terrain-mobility.js";

export const STAGE13E_SCHEMA="stage13e-inner-spawn-placement-v1";
export const MOVED_SLOTS=["stage13c-spawn-03","stage13c-spawn-07"] as const;
export type Stage13eArena="ORIGINAL"|"INNER";
const arenaMode=(arena:Stage13eArena)=>arena==="ORIGINAL"?"EXPERIMENTAL" as const:"INNER" as const;
const totalDurability=(c:any)=>Object.values(c.armorSections as Record<string,number>).reduce((a,b)=>a+b,0)+c.structure;

export function validateInnerSpawnArena(){
  const radius=2.4,original=STAGE13C_ARENA,variant=STAGE13C_INNER_SPAWN_ARENA;
  validateArenaDefinition(variant,radius);
  const unchangedSpawns=original.spawns.filter(s=>!MOVED_SLOTS.includes(s.id as any)).every(s=>JSON.stringify(s)===JSON.stringify(variant.spawns.find(v=>v.id===s.id)));
  const routes=[] as {from:string;to:string;connected:boolean}[];
  for(let i=0;i<variant.spawns.length;i++)for(let j=i+1;j<variant.spawns.length;j++)routes.push({from:variant.spawns[i]!.id,to:variant.spawns[j]!.id,connected:findPath(variant,variant.spawns[i]!.position,variant.spawns[j]!.position,radius)!==undefined});
  const moved=variant.spawns.filter(s=>MOVED_SLOTS.includes(s.id as any)).map(s=>{
    const building=s.id==="stage13c-spawn-03"?variant.obstacles.find(o=>o.id==="perimeter-north")!:variant.obstacles.find(o=>o.id==="perimeter-south")!;
    const edgeClearance=s.id==="stage13c-spawn-03"?building.minY-s.position.y:s.position.y-building.maxY;
    return{id:s.id,position:s.position,facingRadians:s.facingRadians,edgeClearance,radiusMargin:edgeClearance-radius,inwardFacingError:Math.abs(s.facingRadians-(s.position.y>0?-Math.PI/2:Math.PI/2)),minimumSpawnSeparation:Math.min(...variant.spawns.filter(x=>x.id!==s.id).map(x=>distance(s.position,x.position)))};
  });
  return{valid:true,maximumAssaultCollisionRadius:radius,unchangedSpawns,obstaclesUnchanged:JSON.stringify(original.obstacles)===JSON.stringify(variant.obstacles),moved,connectedRoutes:routes.filter(r=>r.connected).length,totalRoutes:routes.length,routes,arenaHash:canonicalSha256(variant)};
}

export function selectStratifiedSeeds(minimumPerSlotChassis=3,scanLimit=96){
  const counts:Record<string,number>={},selected:string[]=[];
  for(let i=0;i<scanLimit;i++){
    const seed=BigInt(i).toString(16).padStart(16,"0"),match=initializeMatch(createStage13cConfiguration(seed,"EXPERIMENTAL"));
    const strata=match.combatants.filter(c=>MOVED_SLOTS.includes(c.spawnId as any)).map(c=>`${c.spawnId}|${c.configuration.chassis.chassisClass}`);
    if(strata.some(k=>(counts[k]??0)<minimumPerSlotChassis)){selected.push(seed);for(const key of strata)counts[key]=(counts[key]??0)+1;}
    if(MOVED_SLOTS.every(slot=>["LIGHT","MEDIUM","HEAVY","ASSAULT"].every(chassis=>(counts[`${slot}|${chassis}`]??0)>=minimumPerSlotChassis)))break;
  }
  if(!MOVED_SLOTS.every(slot=>["LIGHT","MEDIUM","HEAVY","ASSAULT"].every(chassis=>(counts[`${slot}|${chassis}`]??0)>=minimumPerSlotChassis)))throw new Error("Bounded seed scan did not fill all spawn/chassis strata");
  return{selected,counts,scanLimit,minimumPerSlotChassis};
}

export function runStage13eMatch(seed:string,arena:Stage13eArena){
  const match=initializeMatch(createStage13cConfiguration(seed,arenaMode(arena)));
  while(match.phase!==MatchPhase.ACTIVE)stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
  const active=match.activeStartTick!,deployment=match.combatants.map(c=>({combatantId:c.id,spawnId:c.spawnId!,buildId:c.configuration.buildDefinitionId,chassisClass:c.configuration.chassis.chassisClass,position:{...c.position!}}));
  const initial=new Map(match.combatants.map(c=>[c.id,totalDurability(c)]));
  const openingPairs=match.combatants.flatMap(attacker=>match.combatants.filter(target=>target.id!==attacker.id).map(target=>({attackerId:attacker.id,targetId:target.id,attackerSpawnId:attacker.spawnId!,targetSpawnId:target.spawnId!,los:hasDirectLineOfSight(match.configuration.arena,attacker.position!,target.position!),legal:attacker.weaponGroups.some(group=>evaluateWeaponGroup(match,{attackerId:attacker.id,targetId:target.id,weaponGroupId:group.id}).accepted)})));
  const checkpoints:Record<string,Record<string,number>>={"1":{},"3":{},"5":{}};
  while((match.phase as MatchPhase)!==MatchPhase.FINISHED){stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});for(const second of [1,3,5])if(match.tick>=active+second*60&&Object.keys(checkpoints[String(second)]!).length===0)for(const c of match.combatants)checkpoints[String(second)]![c.id]=initial.get(c.id)!-totalDurability(c);}
  for(const second of [1,3,5])if(Object.keys(checkpoints[String(second)]!).length===0)for(const c of match.combatants)checkpoints[String(second)]![c.id]=initial.get(c.id)!-totalDurability(c);
  const first=match.events.find(e=>e.type==="MECH_DESTROYED"),gameplay=finalizeHeadlessMatchResult(match),firstId=first===undefined?undefined:String((first.payload as any).combatantId),telemetry=new Map(gameplay.telemetry.combatants.map(c=>[c.combatantId,c]));
  const combatants=deployment.map(d=>{const t=telemetry.get(d.combatantId)!;return{...d,initialLosAttackers:openingPairs.filter(p=>p.targetId===d.combatantId&&p.los).map(p=>p.attackerSpawnId),initialLegalAttackers:openingPairs.filter(p=>p.targetId===d.combatantId&&p.legal).map(p=>p.attackerSpawnId),damageAt1:checkpoints["1"]![d.combatantId]!,damageAt3:checkpoints["3"]![d.combatantId]!,damageAt5:checkpoints["5"]![d.combatantId]!,firstEliminated:firstId===d.combatantId,survivalSeconds:t.survivalSeconds,pathFailures:t.pathFailures,replans:t.replans,movementIntentChanges:t.movementIntentChanges,distanceTraveled:t.distanceTraveled,won:gameplay.winnerId===d.combatantId};});
  const deterministic={schemaVersion:STAGE13E_SCHEMA,arena,seed,openingPairs,combatants,finishReason:gameplay.finishReason,durationTicks:gameplay.durationTicks,eventHash:gameplay.eventHash,finalStateHash:gameplay.finalStateHash,telemetryHash:gameplay.telemetryHash,rngDrawCount:gameplay.rngDrawCount};
  return{deterministic,hash:canonicalSha256(deterministic)};
}

export function aggregateStage13e(arena:Stage13eArena,matches:readonly ReturnType<typeof runStage13eMatch>[]){
  const rows=matches.flatMap(m=>m.deterministic.combatants),moved=rows.filter(r=>MOVED_SLOTS.includes(r.spawnId as any));
  const bySlotChassis=Object.fromEntries(MOVED_SLOTS.flatMap(slot=>["LIGHT","MEDIUM","HEAVY","ASSAULT"].map(chassis=>{const x=moved.filter(r=>r.spawnId===slot&&r.chassisClass===chassis);return[`${slot}|${chassis}`,{count:x.length,legalAttackers:mean(x.map(r=>r.initialLegalAttackers.length)),damageAt1:mean(x.map(r=>r.damageAt1)),damageAt3:mean(x.map(r=>r.damageAt3)),damageAt5:mean(x.map(r=>r.damageAt5)),firstEliminations:x.filter(r=>r.firstEliminated).length,meanSurvival:mean(x.map(r=>r.survivalSeconds)),wins:x.filter(r=>r.won).length,replans:x.reduce((s,r)=>s+r.replans,0),pathFailures:x.reduce((s,r)=>s+r.pathFailures,0),movementIntentChanges:x.reduce((s,r)=>s+r.movementIntentChanges,0)}]})));
  const deterministic={schemaVersion:STAGE13E_SCHEMA,arena,count:matches.length,seeds:matches.map(m=>m.deterministic.seed),movedSlots:{appearances:moved.length,initialLosAttackers:mean(moved.map(r=>r.initialLosAttackers.length)),initialLegalAttackers:mean(moved.map(r=>r.initialLegalAttackers.length)),damageAt1:mean(moved.map(r=>r.damageAt1)),damageAt3:mean(moved.map(r=>r.damageAt3)),damageAt5:mean(moved.map(r=>r.damageAt5)),firstEliminations:moved.filter(r=>r.firstEliminated).length,meanSurvival:mean(moved.map(r=>r.survivalSeconds)),wins:moved.filter(r=>r.won).length,replans:moved.reduce((s,r)=>s+r.replans,0),pathFailures:moved.reduce((s,r)=>s+r.pathFailures,0),movementIntentChanges:moved.reduce((s,r)=>s+r.movementIntentChanges,0)},bySlotChassis,outcomes:{victories:matches.filter(m=>m.deterministic.finishReason==="COMBAT_VICTORY").length,zeroSurvivor:matches.filter(m=>m.deterministic.finishReason==="ZERO_SURVIVOR").length,timeouts:matches.filter(m=>m.deterministic.finishReason==="HARD_TIMEOUT").length},matchHashes:matches.map(m=>m.hash)};
  return{deterministic,hash:canonicalSha256(deterministic)};
}

export function exposureReplacement(original:ReturnType<typeof aggregateStage13e>["deterministic"],inner:ReturnType<typeof aggregateStage13e>["deterministic"],matchesOriginal:readonly ReturnType<typeof runStage13eMatch>[],matchesInner:readonly ReturnType<typeof runStage13eMatch>[]){
  const adjacent:Record<string,string[]>={"stage13c-spawn-03":["stage13c-spawn-02","stage13c-spawn-04"],"stage13c-spawn-07":["stage13c-spawn-06","stage13c-spawn-08"]};
  const count=(matches:readonly ReturnType<typeof runStage13eMatch>[],kind:"side"|"center")=>matches.flatMap(m=>m.deterministic.combatants).filter(r=>MOVED_SLOTS.includes(r.spawnId as any)).reduce((sum,r)=>sum+r.initialLegalAttackers.filter(a=>kind==="side"?adjacent[r.spawnId]!.includes(a):!adjacent[r.spawnId]!.includes(a)).length,0);
  const originalSide=count(matchesOriginal,"side"),innerSide=count(matchesInner,"side"),originalCenter=count(matchesOriginal,"center"),innerCenter=count(matchesInner,"center");
  return{definition:"Side = the two same-edge corner slots adjacent to each moved slot; center/other = every other spawn slot.",originalSide,innerSide,originalCenter,innerCenter,flagCenterExposureReplacedSideExposure:innerSide<originalSide&&innerCenter>originalCenter,legalAttackerMeanDelta:inner.movedSlots.initialLegalAttackers-original.movedSlots.initialLegalAttackers};
}
