import { distance, GEOMETRY_EPSILON, normalizeAngleRadians } from "../arena/geometry.js";
import { resolveSharedAuthority, shortestSignedAngleDifference, turnToward } from "../arena/movement.js";
import { positionValidForRadius, segmentClearForRadius } from "../arena/path-clearance.js";
import { CHASSIS_DEFINITIONS } from "../content/chassis.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import type { ArenaDefinition } from "../domain/arena.js";
import type { ChassisDefinition } from "../domain/chassis.js";
import type { Vector2 } from "../domain/vector.js";

export const STAGE13A_SCHEMA = "stage13a-experimental-physical-mobility-v1";
export const STAGE13A_TICK_RATE = 60;

export interface ExperimentalMobilityParameters {
  readonly acceleration: number;
  readonly braking: number;
}

export const STAGE13A_PARAMETERS = Object.freeze({
  LIGHT: Object.freeze({ acceleration: 15, braking: 18 }),
  MEDIUM: Object.freeze({ acceleration: 9, braking: 12 }),
  HEAVY: Object.freeze({ acceleration: 5, braking: 7 }),
  ASSAULT: Object.freeze({ acceleration: 2.5, braking: 3 }),
} satisfies Record<ChassisDefinition["chassisClass"], ExperimentalMobilityParameters>);

export interface ExperimentalMobilityState {
  readonly position: Vector2;
  readonly facingRadians: number;
  readonly forwardSpeed: number;
}

export interface ExperimentalMobilityCommand {
  readonly objective?: Vector2;
  readonly facingIntentRadians?: number;
  /** Adapter-specific waypoint precision; Stage 13A fixtures retain the 0.1 default. */
  readonly arrivalTolerance?: number;
}

export interface ExperimentalMobilityStep {
  readonly state: ExperimentalMobilityState;
  readonly desiredHeading: number;
  readonly headingErrorBefore: number;
  readonly headingErrorAfter: number;
  readonly rotationOpportunity: number;
  readonly rotationUsed: number;
  readonly rotationFraction: number;
  readonly translationFraction: number;
  readonly maximumTranslationOpportunity: number;
  readonly translationBudget: number;
  readonly translationUsed: number;
  readonly brakingDistance: number;
  readonly braking: boolean;
  readonly blocked: boolean;
  readonly arrived: boolean;
}

const approach=(current:number,target:number,increase:number,decrease:number)=>current<target?Math.min(target,current+increase):current-target<=decrease?target:current-decrease;

/** Experiment-only forward locomotion. No production module imports this file. */
export function stepExperimentalMobility(
  state: ExperimentalMobilityState,
  command: ExperimentalMobilityCommand,
  chassis: ChassisDefinition,
  arena: ArenaDefinition,
  tickRate=STAGE13A_TICK_RATE,
): ExperimentalMobilityStep {
  if(!Number.isFinite(state.forwardSpeed)||state.forwardSpeed<0)throw new Error("Experimental forward speed must be finite and non-negative");
  if(!Number.isFinite(tickRate)||tickRate<=0)throw new Error("Experimental tick rate must be positive");
  const parameters=STAGE13A_PARAMETERS[chassis.chassisClass],dt=1/tickRate,maxSpeed=chassis.relativeSpeed*MOVEMENT_CONFIG.speedUnitsPerRelativePoint,maxTurn=chassis.relativeTurnRate*MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint,arrivalTolerance=command.arrivalTolerance??0.1;
  if(!Number.isFinite(arrivalTolerance)||arrivalTolerance<0)throw new Error("Experimental arrival tolerance must be finite and non-negative");
  const remaining=command.objective===undefined?Number.POSITIVE_INFINITY:distance(state.position,command.objective);
  const objectiveHeading=command.objective===undefined||remaining<=GEOMETRY_EPSILON?state.facingRadians:Math.atan2(command.objective.y-state.position.y,command.objective.x-state.position.x);
  const desiredHeading=command.facingIntentRadians??objectiveHeading,rotationOpportunity=maxTurn*dt,maximumTranslationOpportunity=maxSpeed*dt;
  const shared=resolveSharedAuthority(state.facingRadians,desiredHeading,rotationOpportunity,maximumTranslationOpportunity);
  const headingErrorBefore=Math.abs(shortestSignedAngleDifference(state.facingRadians,desiredHeading)),headingErrorAfter=Math.abs(shortestSignedAngleDifference(shared.facing,objectiveHeading));
  const brakingDistance=state.forwardSpeed*state.forwardSpeed/(2*parameters.braking),stoppingForArrival=command.objective!==undefined&&remaining<=brakingDistance+arrivalTolerance;
  const stoppingForHeading=command.objective!==undefined&&headingErrorAfter>Math.PI/3;
  const braking=command.objective===undefined||stoppingForArrival||stoppingForHeading;
  const targetSpeed=braking?0:maxSpeed;
  let nextSpeed=approach(state.forwardSpeed,targetSpeed,parameters.acceleration*dt,parameters.braking*dt);
  if(nextSpeed<=1e-12)nextSpeed=0;
  const translationBudget=Math.min(shared.translationBudget,nextSpeed*dt,remaining),arrived=command.objective!==undefined&&remaining<=arrivalTolerance;
  if(arrived){nextSpeed=0;return{state:Object.freeze({position:Object.freeze({...state.position}),facingRadians:shared.facing,forwardSpeed:0}),desiredHeading,headingErrorBefore,headingErrorAfter,rotationOpportunity,rotationUsed:shared.rotationUsed,rotationFraction:shared.rotationFraction,translationFraction:shared.translationFraction,maximumTranslationOpportunity,translationBudget:0,translationUsed:0,braking:true,brakingDistance,blocked:false,arrived:true};}
  const candidate={x:state.position.x+Math.cos(shared.facing)*translationBudget,y:state.position.y+Math.sin(shared.facing)*translationBudget};
  const blocked=translationBudget>GEOMETRY_EPSILON&&(!positionValidForRadius(arena,candidate,chassis.collisionRadius)||!segmentClearForRadius(arena,state.position,candidate,chassis.collisionRadius));
  const position=blocked?{...state.position}:candidate,translationUsed=blocked?0:translationBudget;
  if(blocked)nextSpeed=0;
  return{state:Object.freeze({position:Object.freeze(position),facingRadians:shared.facing,forwardSpeed:nextSpeed}),desiredHeading,headingErrorBefore,headingErrorAfter,rotationOpportunity,rotationUsed:shared.rotationUsed,rotationFraction:shared.rotationFraction,translationFraction:shared.translationFraction,maximumTranslationOpportunity,translationBudget,translationUsed,braking,brakingDistance,blocked,arrived:false};
}

export type Stage13aFixtureName="STRAIGHT_ACCELERATION"|"STRAIGHT_BRAKING"|"STOP_DISTANCE"|"TURN_90"|"TURN_180"|"WAYPOINT_ARRIVAL"|"OBSTACLE_APPROACH"|"COLLISION_RECOVERY"|"CLOSE_ANGULAR";
export interface Stage13aFixtureResult {readonly fixture:Stage13aFixtureName;readonly chassisClass:ChassisDefinition["chassisClass"];readonly ticks:number;readonly elapsedSeconds:number;readonly distanceTraveled:number;readonly finalSpeed:number;readonly maximumSpeed:number;readonly maximumObservedSpeed:number;readonly timeToEightyPercentSpeed:number|null;readonly stopTimeSeconds:number|null;readonly stopDistance:number|null;readonly overshoot:number;readonly turnCompletionSeconds:number|null;readonly distanceDuringTurn:number;readonly blockedTicks:number;readonly recoveryCommands:number;readonly completedWaypoints:number;readonly arrived:boolean;readonly maximumCombinedAuthority:number;readonly finite:boolean;readonly trajectoryHashInput:readonly unknown[];}

const openArena: ArenaDefinition={id:"stage13a-open" as any,version:"stage13a-experiment-v1",width:160,height:120,obstacles:[],spawns:[]};
const obstacleArena: ArenaDefinition={...openArena,id:"stage13a-obstacle" as any,obstacles:[{id:"stage13a-block",shape:"rectangle",minX:10,minY:-8,maxX:18,maxY:8}]};
export function stage13aArena(fixture:Stage13aFixtureName):ArenaDefinition{return fixture==="OBSTACLE_APPROACH"||fixture==="COLLISION_RECOVERY"?obstacleArena:openArena;}
export function stage13aChassis(chassisClass:ChassisDefinition["chassisClass"]):ChassisDefinition{return CHASSIS_DEFINITIONS.find(x=>x.chassisClass===chassisClass)!;}

export function runStage13aFixture(fixture:Stage13aFixtureName,chassisClass:ChassisDefinition["chassisClass"]):Stage13aFixtureResult{
  const chassis=stage13aChassis(chassisClass),arena=stage13aArena(fixture),max=chassis.relativeSpeed*MOVEMENT_CONFIG.speedUnitsPerRelativePoint,turn=chassis.relativeTurnRate*MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint;
  let state:ExperimentalMobilityState={position:{x:fixture==="OBSTACLE_APPROACH"||fixture==="COLLISION_RECOVERY"?0:-30,y:0},facingRadians:0,forwardSpeed:fixture==="STRAIGHT_BRAKING"||fixture==="STOP_DISTANCE"||fixture==="TURN_90"||fixture==="TURN_180"?max:0};
  const start={...state.position},waypoints:Vector2[] = fixture==="CLOSE_ANGULAR"?[{x:8,y:0},{x:0,y:8},{x:-8,y:0},{x:0,y:-8}]:fixture==="WAYPOINT_ARRIVAL"?[{x:-5,y:0},{x:-5,y:10},{x:8,y:10}]:[{x:40,y:0}];
  let waypoint=0,ticks=0,total=0,maxObserved=state.forwardSpeed,time80:number|null=state.forwardSpeed>=max*.8?0:null,stopTime:number|null=null,stopDistance:number|null=null,turnDone:number|null=null,distanceDuringTurn=0,blockedTicks=0,recoveryCommands=0,maxAuthority=0,brakeStart:Vector2|undefined,originalHeading=state.facingRadians;const trace:unknown[]=[];
  const maximumTicks=2400;
  while(ticks<maximumTicks){
    let objective:Vector2|undefined=waypoints[Math.min(waypoint,waypoints.length-1)];
    if(fixture==="STRAIGHT_BRAKING"||fixture==="STOP_DISTANCE"){objective=undefined;brakeStart??={...state.position};}
    if(fixture==="TURN_90")objective={x:state.position.x,y:35};
    if(fixture==="TURN_180")objective={x:-60,y:0};
    if(fixture==="COLLISION_RECOVERY"&&blockedTicks>0){objective={x:0,y:20};if(recoveryCommands===0)recoveryCommands=1;}
    const before=state,step=stepExperimentalMobility(state,{...(objective===undefined?{}:{objective})},chassis,arena);state=step.state;ticks++;const moved=distance(before.position,state.position);total+=moved;maxObserved=Math.max(maxObserved,state.forwardSpeed);maxAuthority=Math.max(maxAuthority,step.rotationFraction+(step.maximumTranslationOpportunity<=0?0:step.translationUsed/step.maximumTranslationOpportunity));
    if(step.headingErrorAfter>Math.PI/36)distanceDuringTurn+=moved;if(time80===null&&state.forwardSpeed>=max*.8)time80=ticks/STAGE13A_TICK_RATE;if(step.blocked)blockedTicks++;
    if(turnDone===null&&(fixture==="TURN_90"||fixture==="TURN_180")&&Math.abs(normalizeAngleRadians(state.facingRadians-step.desiredHeading))<=turn/STAGE13A_TICK_RATE+1e-12)turnDone=ticks/STAGE13A_TICK_RATE;
    if(brakeStart!==undefined&&stopTime===null&&state.forwardSpeed<=1e-12){stopTime=ticks/STAGE13A_TICK_RATE;stopDistance=distance(brakeStart,state.position);}
    if(step.arrived){waypoint++;if(waypoint>=waypoints.length&&fixture!=="TURN_90"&&fixture!=="TURN_180")break;}
    trace.push([ticks,state.position.x,state.position.y,state.facingRadians,state.forwardSpeed,step.blocked,waypoint]);
    if((fixture==="STRAIGHT_BRAKING"||fixture==="STOP_DISTANCE")&&stopTime!==null)break;
    if((fixture==="TURN_90"||fixture==="TURN_180")&&turnDone!==null&&ticks>turnDone*STAGE13A_TICK_RATE+30)break;
    if(fixture==="OBSTACLE_APPROACH"&&step.blocked)break;
    if(fixture==="COLLISION_RECOVERY"&&recoveryCommands>0&&step.arrived)break;
  }
  const finalObjective=waypoints[Math.min(waypoint,waypoints.length-1)]!,overshoot=Math.max(0,distance(start,state.position)-distance(start,finalObjective)),arrived=waypoint>=waypoints.length||(fixture==="COLLISION_RECOVERY"&&recoveryCommands>0&&distance(state.position,{x:0,y:20})<=.1);
  return{fixture,chassisClass,ticks,elapsedSeconds:ticks/STAGE13A_TICK_RATE,distanceTraveled:total,finalSpeed:state.forwardSpeed,maximumSpeed:max,maximumObservedSpeed:maxObserved,timeToEightyPercentSpeed:time80,stopTimeSeconds:stopTime,stopDistance,overshoot,turnCompletionSeconds:turnDone,distanceDuringTurn,blockedTicks,recoveryCommands,completedWaypoints:waypoint,arrived,maximumCombinedAuthority:maxAuthority,finite:[state.position.x,state.position.y,state.facingRadians,state.forwardSpeed,total].every(Number.isFinite),trajectoryHashInput:trace};
}

export function productionReferenceTimeToMaximum(chassisClass:ChassisDefinition["chassisClass"]):number{return 1/STAGE13A_TICK_RATE;}
export function productionReferenceHeadingChange(chassisClass:ChassisDefinition["chassisClass"],degrees:90|180){const chassis=stage13aChassis(chassisClass),maximum=chassis.relativeSpeed*MOVEMENT_CONFIG.speedUnitsPerRelativePoint,turnOpportunity=chassis.relativeTurnRate*MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint/STAGE13A_TICK_RATE,target=degrees===90?Math.PI/2:Math.PI;let facing=0,ticks=0,distanceDuringTurn=0;while(ticks<600){facing=turnToward(facing,target,turnOpportunity);ticks++;const error=Math.abs(shortestSignedAngleDifference(facing,target));if(error>Math.PI/36&&error<=Math.PI/3)distanceDuringTurn+=maximum/STAGE13A_TICK_RATE;if(error<=turnOpportunity+1e-12)break;}return{completionSeconds:ticks/STAGE13A_TICK_RATE,distanceDuringTurn};}
