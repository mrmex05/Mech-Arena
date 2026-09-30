import {distance,normalizeAngleRadians} from "../arena/geometry.js";
import {maximumSpeed,setMovementObjective,stepMovement,turnRate,turnToward} from "../arena/movement.js";
import {positionValidForRadius,segmentClearForRadius} from "../arena/path-clearance.js";
import {stepThermal} from "../combat/thermal-update.js";
import {gatherFiringIntents} from "../combat/firing.js";
import {advanceAndResolveAttacks,commitFiringIntents} from "../combat/attacks.js";
import {finalizeCombatOutcome} from "../combat/damage.js";
import {canonicalSha256} from "../core/hashes.js";
import {initializeMatch} from "../core/initialize-match.js";
import {stepMatch} from "../core/step-match.js";
import type {ArmorFacing} from "../domain/armor.js";
import type {CombatantState} from "../domain/combatant.js";
import {MatchPhase} from "../domain/match.js";
import {classifyAttackFacing} from "../combat/directional-armor.js";
import {createStage10bConfiguration,defenderRelativePoint,EXPERIMENT_ACTIVE_TICKS,MEANINGFUL_FLANK_TICKS} from "./stage10b-flanking.js";

export const STAGE10E_SCHEMA="stage10e-reverse-navigation-v1" as const;
export const STAGE10E_RATIOS=Object.freeze([0,0.25,0.4,0.5] as const);
export const STAGE10E_TERRAINS=Object.freeze(["OPEN","OBSTACLE_ADJACENT","BOUNDARY_ADJACENT"] as const);
export const REVERSE_CANDIDATE_OFFSETS=Object.freeze([0,-Math.PI/12,Math.PI/12,-Math.PI/6,Math.PI/6,-Math.PI/4,Math.PI/4,-Math.PI/3,Math.PI/3] as const);
export type Stage10eTerrain=typeof STAGE10E_TERRAINS[number];
export interface Stage10eSpec{readonly seed:string;readonly reverseRatio:number;readonly defenderTurnId:"assault"|"medium"|"light";readonly orientation:"FORWARD"|"REVERSED";readonly terrain:Stage10eTerrain;}
type Reject="NONE"|"STATIC"|"BOUNDARY"|"LIVE"|"PINNED";
const blank=():Record<ArmorFacing,number>=>({FRONT:0,RIGHT:0,REAR:0,LEFT:0});
function bearing(d:CombatantState,a:CombatantState){return Math.atan2(a.position!.y-d.position!.y,a.position!.x-d.position!.x);}
function requests(a:CombatantState,d:CombatantState){return a.weaponGroups.map(g=>({attackerId:a.id,targetId:d.id,weaponGroupId:g.id}));}
function validArenaPoint(match:any,p:{x:number;y:number},radius:number){const {width,height}=match.configuration.arena;return p.x-radius>=-width/2&&p.x+radius<=width/2&&p.y-radius>=-height/2&&p.y+radius<=height/2;}
export interface ReverseStepResult{readonly reason:Reject;readonly displacement:number;readonly offset:number;readonly attempted:number;readonly lateral:number;readonly reverse:number;}
export interface SharedAuthorityStepResult extends ReverseStepResult{readonly rotationFraction:number;readonly translationFraction:number;readonly availableTurn:number;readonly actualTurn:number;readonly availableTranslation:number;readonly forfeitedTranslation:number;}

/** Experiment-local signed locomotion execution. Facing and travel are deliberately independent. */
export function stepExperimentalReverse(match:any,d:CombatantState,a:CombatantState,ratio:number):ReverseStepResult{
  const old={...d.position!},facing=turnToward(d.facingRadians!,bearing(d,a),turnRate(d)/match.configuration.rules.tickRate);d.facingRadians=facing;
  const step=maximumSpeed(d)*ratio/match.configuration.rules.tickRate;if(step===0){d.velocity={x:0,y:0};return{reason:"NONE",displacement:0,offset:0,attempted:1,lateral:0,reverse:0};}
  const radius=d.configuration.chassis.collisionRadius,otherRadius=a.configuration.chassis.collisionRadius,reverseHeading=normalizeAngleRadians(facing+Math.PI);let last:Reject="PINNED",attempted=0;
  for(const offset of REVERSE_CANDIDATE_OFFSETS){attempted++;const heading=reverseHeading+offset,candidate={x:old.x+Math.cos(heading)*step,y:old.y+Math.sin(heading)*step};
    if(!validArenaPoint(match,candidate,radius)){last="BOUNDARY";continue;}
    if(!positionValidForRadius(match.configuration.arena,candidate,radius)||!segmentClearForRadius(match.configuration.arena,old,candidate,radius)){last="STATIC";continue;}
    if(distance(candidate,a.position!)<radius+otherRadius){last="LIVE";continue;}
    d.position=candidate;d.velocity={x:(candidate.x-old.x)*match.configuration.rules.tickRate,y:(candidate.y-old.y)*match.configuration.rules.tickRate};
    return{reason:"NONE",displacement:step,offset,attempted,lateral:Math.abs(Math.sin(offset))*step,reverse:Math.max(0,Math.cos(offset))*step};
  }
  d.velocity={x:0,y:0};return{reason:last,displacement:0,offset:0,attempted,lateral:0,reverse:0};
}

/** Experiment-local finite action budget. Rotation and bounded reverse translation share one normalized tick opportunity. */
export function stepExperimentalSharedAuthority(match:any,d:CombatantState,a:CombatantState,ratio:number):SharedAuthorityStepResult{
  const old={...d.position!},availableTurn=turnRate(d)/match.configuration.rules.tickRate,targetBearing=bearing(d,a),error=Math.abs(normalizeAngleRadians(targetBearing-d.facingRadians!)),actualTurn=Math.min(error,availableTurn),rotationFraction=availableTurn>0?actualTurn/availableTurn:0,translationFraction=Math.max(0,1-rotationFraction);d.facingRadians=turnToward(d.facingRadians!,targetBearing,actualTurn);const fullTranslation=maximumSpeed(d)*ratio/match.configuration.rules.tickRate,availableTranslation=fullTranslation*translationFraction;if(availableTranslation<=1e-12){d.velocity={x:0,y:0};return{reason:"NONE",displacement:0,offset:0,attempted:0,lateral:0,reverse:0,rotationFraction,translationFraction,availableTurn,actualTurn,availableTranslation,forfeitedTranslation:fullTranslation};}
  const radius=d.configuration.chassis.collisionRadius,otherRadius=a.configuration.chassis.collisionRadius,reverseHeading=normalizeAngleRadians(d.facingRadians!+Math.PI);let last:Reject="PINNED",attempted=0;for(const offset of REVERSE_CANDIDATE_OFFSETS){attempted++;const heading=reverseHeading+offset,candidate={x:old.x+Math.cos(heading)*availableTranslation,y:old.y+Math.sin(heading)*availableTranslation};if(!validArenaPoint(match,candidate,radius)){last="BOUNDARY";continue;}if(!positionValidForRadius(match.configuration.arena,candidate,radius)||!segmentClearForRadius(match.configuration.arena,old,candidate,radius)){last="STATIC";continue;}if(distance(candidate,a.position!)<radius+otherRadius){last="LIVE";continue;}d.position=candidate;d.velocity={x:(candidate.x-old.x)*match.configuration.rules.tickRate,y:(candidate.y-old.y)*match.configuration.rules.tickRate};return{reason:"NONE",displacement:availableTranslation,offset,attempted,lateral:Math.abs(Math.sin(offset))*availableTranslation,reverse:Math.max(0,Math.cos(offset))*availableTranslation,rotationFraction,translationFraction,availableTurn,actualTurn,availableTranslation,forfeitedTranslation:fullTranslation-availableTranslation};}d.velocity={x:0,y:0};return{reason:last,displacement:0,offset:0,attempted,lateral:0,reverse:0,rotationFraction,translationFraction,availableTurn,actualTurn,availableTranslation,forfeitedTranslation:fullTranslation};
}

export interface Stage10eResult{readonly spec:Stage10eSpec;readonly sectorTicks:Record<ArmorFacing,number>;readonly meaningfulFlank:boolean;readonly timeToSide?:number;readonly timeToRear?:number;readonly timeToMeaningful?:number;readonly distance:{readonly start:number;readonly end:number;readonly net:number;readonly minimum:number;readonly maximum:number;readonly mean:number};readonly angular:{readonly attackerGain:number;readonly defenderRotation:number;readonly stalledAdvantageTicks:number};readonly reverse:{readonly commanded:number;readonly translated:number;readonly rejectedStatic:number;readonly rejectedBoundary:number;readonly rejectedLive:number;readonly pinned:number;readonly repeatedRejects:number;readonly recoveries:number;readonly recoverySuccess:number;readonly headingChanges:number;readonly lateral:number;readonly reverse:number;readonly maximumDeviation:number;readonly zeroProgressIntervals:number;readonly pinnedTicks:number};readonly firing:{readonly shots:number;readonly hits:number;readonly damage:number;readonly averageHeat:number;readonly movementPenalty:number};readonly rngDraws:number;readonly eventHash:string;readonly stateHash:string;}

export function runStage10e(spec:Stage10eSpec):Stage10eResult{
  if(!STAGE10E_RATIOS.includes(spec.reverseRatio as any))throw new Error("Unsupported Stage 10E ratio");
  const match=initializeMatch(createStage10bConfiguration(spec.seed,"light",spec.defenderTurnId,spec.orientation,"OPEN"),2,8,true);while(match.phase!==MatchPhase.ACTIVE)stepMatch(match,{fireControlMode:"NONE"});
  const a=match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:attacker"))!,d=match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:defender"))!;a.ai.nextDecisionTick=d.ai.nextDecisionTick=Number.MAX_SAFE_INTEGER;
  if(spec.terrain==="OBSTACLE_ADJACENT"){d.position={x:-12,y:0};d.facingRadians=Math.PI;a.position={x:-42,y:0};a.facingRadians=0;}
  if(spec.terrain==="BOUNDARY_ADJACENT"){d.position={x:56-d.configuration.chassis.collisionRadius,y:24};d.facingRadians=Math.PI;a.position={x:28,y:24};a.facingRadians=0;}
  const sectors=blank(),start=distance(a.position!,d.position!),distances:number[]=[];let sideRun=0,rearRun=0,maxSide=0,maxRear=0,firstSide:number|undefined,firstRear:number|undefined,firstMeaningful:number|undefined,flankFire=false,attackerAnglePrev=bearing(d,a),attackerGain=0,defenderRotation=0,previousFacing=d.facingRadians!,stalledAdvantage=0,commanded=0,translated=0,rejectedStatic=0,rejectedBoundary=0,rejectedLive=0,pinned=0,repeatedRejects=0,recoveries=0,recoverySuccess=0,headingChanges=0,lateral=0,reverse=0,maxDeviation=0,zeroIntervals=0,zeroRun=0,pinnedTicks=0,lastReject:Reject="NONE",lastOffset=0,shots=0,hits=0,damage=0,heat=0,movementPenalty=0,seen=match.events.length;
  for(let tick=0;tick<EXPERIMENT_ACTIVE_TICKS&&a.lifecycle==="ACTIVE"&&d.lifecycle==="ACTIVE";tick++){
    match.tick++;const phase=Math.min(2,Math.floor(tick/(EXPERIMENT_ACTIVE_TICKS/3))),desired=(["FRONT","LEFT","REAR"] as const)[phase]!;if(tick%15===0)setMovementObjective(match,a.id,defenderRelativePoint(d,desired,18));delete d.navigation;stepMovement(match);
    commanded++;const r=stepExperimentalReverse(match,d,a,spec.reverseRatio);if(r.reason!=="NONE"&&lastReject==="NONE")recoveries++;if(r.displacement>0){translated++;if(lastReject!=="NONE")recoverySuccess++;zeroRun=0;}else{zeroRun++;pinnedTicks++;if(zeroRun===45)zeroIntervals++;}if(r.reason==="STATIC")rejectedStatic++;if(r.reason==="BOUNDARY")rejectedBoundary++;if(r.reason==="LIVE")rejectedLive++;if(r.reason==="PINNED")pinned++;if(r.reason!=="NONE"&&r.reason===lastReject)repeatedRejects++;if(r.displacement>0&&Math.abs(r.offset-lastOffset)>1e-12)headingChanges++;lastReject=r.reason;lastOffset=r.offset;lateral+=r.lateral;reverse+=r.reverse;maxDeviation=Math.max(maxDeviation,Math.abs(r.offset));
    const sector=classifyAttackFacing(d.position!,d.facingRadians!,a.position!,a.position!);sectors[sector]++;if(sector==="REAR"){rearRun++;sideRun=0;if(firstRear===undefined)firstRear=tick;}else if(sector==="LEFT"||sector==="RIGHT"){sideRun++;rearRun=0;if(firstSide===undefined)firstSide=tick;}else sideRun=rearRun=0;maxSide=Math.max(maxSide,sideRun);maxRear=Math.max(maxRear,rearRun);
    const attackerAngle=bearing(d,a);attackerGain+=Math.abs(normalizeAngleRadians(attackerAngle-attackerAnglePrev));attackerAnglePrev=attackerAngle;const rotation=Math.abs(normalizeAngleRadians(d.facingRadians!-previousFacing));defenderRotation+=rotation;previousFacing=d.facingRadians!;if(maximumSpeed(a)>maximumSpeed(d)*spec.reverseRatio&&Math.abs(normalizeAngleRadians(attackerAngle-d.facingRadians!))<0.1)stalledAdvantage++;
    distances.push(distance(a.position!,d.position!));heat+=d.heat.current;movementPenalty+=Math.hypot(d.velocity?.x??0,d.velocity?.y??0);stepThermal(match);const before=new Set(match.attacks.map(x=>x.id)),intents=gatherFiringIntents(match,[...requests(a,d),...requests(d,a)]);commitFiringIntents(match,intents);const launched=match.attacks.filter(x=>!before.has(x.id));shots+=launched.filter(x=>x.attackerId===d.id).length;const attackerShots=launched.filter(x=>x.attackerId===a.id).length;if(attackerShots&&(sideRun>=MEANINGFUL_FLANK_TICKS||rearRun>=MEANINGFUL_FLANK_TICKS)){flankFire=true;if(firstMeaningful===undefined)firstMeaningful=tick;}advanceAndResolveAttacks(match);finalizeCombatOutcome(match);
    for(const event of match.events.slice(seen)){const p=event.payload as any;if(event.type==="ATTACK_HIT"&&p.attackerId===d.id)hits++;if((event.type==="ARMOR_DAMAGED"||event.type==="STRUCTURE_DAMAGED")&&p.attackerId===d.id)damage+=p.amountApplied;}seen=match.events.length;
  }
  const end=distance(a.position!,d.position!);return{spec,sectorTicks:sectors,meaningfulFlank:(maxSide>=MEANINGFUL_FLANK_TICKS||maxRear>=MEANINGFUL_FLANK_TICKS)&&flankFire,...(firstSide===undefined?{}:{timeToSide:firstSide}),...(firstRear===undefined?{}:{timeToRear:firstRear}),...(firstMeaningful===undefined?{}:{timeToMeaningful:firstMeaningful}),distance:{start,end,net:end-start,minimum:Math.min(...distances),maximum:Math.max(...distances),mean:distances.reduce((s,x)=>s+x,0)/distances.length},angular:{attackerGain,defenderRotation,stalledAdvantageTicks:stalledAdvantage},reverse:{commanded,translated,rejectedStatic,rejectedBoundary,rejectedLive,pinned,repeatedRejects,recoveries,recoverySuccess,headingChanges,lateral,reverse,maximumDeviation:maxDeviation,zeroProgressIntervals:zeroIntervals,pinnedTicks},firing:{shots,hits,damage,averageHeat:heat/Math.max(1,distances.length),movementPenalty:movementPenalty/Math.max(1,distances.length)},rngDraws:match.rngDrawCount,eventHash:canonicalSha256(match.events),stateHash:canonicalSha256({tick:match.tick,phase:match.phase,combatants:match.combatants,attacks:match.attacks,projectiles:match.projectiles,rngState:match.rngState,rngDrawCount:match.rngDrawCount})};
}
export function stage10eHash(value:unknown){return canonicalSha256(value);}
