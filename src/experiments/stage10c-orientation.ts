import { distance, normalizeAngleRadians } from "../arena/geometry.js";
import { setMovementObjective } from "../arena/movement.js";
import { classifyAttackFacing } from "../combat/directional-armor.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { ArmorFacing } from "../domain/armor.js";
import type { CombatantState } from "../domain/combatant.js";
import { MatchPhase } from "../domain/match.js";
import { createStage10bConfiguration, defenderRelativePoint, EXPERIMENT_ACTIVE_TICKS, MEANINGFUL_FLANK_TICKS } from "./stage10b-flanking.js";

export const STAGE10C_SCHEMA="stage10c-defender-orientation-v1" as const;
export const STAGE10C_POLICIES=Object.freeze(["STATIONARY","CLOSING","LATERAL_LEFT","LATERAL_RIGHT","RETREATING","FIXED_WORLD"] as const);
export const STAGE10C_TURNS=Object.freeze(["assault","medium","light"] as const);
export type Stage10cPolicy=typeof STAGE10C_POLICIES[number];
export interface Stage10cSpec{readonly seed:string;readonly policy:Stage10cPolicy;readonly defenderTurnId:typeof STAGE10C_TURNS[number];readonly orientation:"FORWARD"|"REVERSED";}
const blank=():Record<ArmorFacing,number>=>({FRONT:0,RIGHT:0,REAR:0,LEFT:0});
export function frontAngleError(defender:CombatantState,attacker:CombatantState){if(!defender.position||defender.facingRadians===undefined||!attacker.position)throw new Error("Placed combatants required");return Math.abs(normalizeAngleRadians(Math.atan2(attacker.position.y-defender.position.y,attacker.position.x-defender.position.x)-defender.facingRadians));}
export function defenderObjective(policy:Stage10cPolicy,defender:CombatantState,attacker:CombatantState,orientation:"FORWARD"|"REVERSED"){
  if(!defender.position||!attacker.position)throw new Error("Placed combatants required");const dx=attacker.position.x-defender.position.x,dy=attacker.position.y-defender.position.y,length=Math.max(1e-9,Math.hypot(dx,dy)),x=dx/length,y=dy/length,scale=18;
  if(policy==="STATIONARY")return undefined;if(policy==="CLOSING")return{...attacker.position};if(policy==="RETREATING")return{x:defender.position.x-x*scale,y:defender.position.y-y*scale};
  if(policy==="LATERAL_LEFT")return{x:defender.position.x-y*scale,y:defender.position.y+x*scale};if(policy==="LATERAL_RIGHT")return{x:defender.position.x+y*scale,y:defender.position.y-x*scale};
  return orientation==="FORWARD"?{x:0,y:-25}:{x:0,y:25};
}
function requests(a:CombatantState,d:CombatantState){return a.weaponGroups.map(g=>({attackerId:a.id,targetId:d.id,weaponGroupId:g.id}));}
export interface Stage10cResult{readonly spec:Stage10cSpec;readonly sectorTicks:Record<ArmorFacing,number>;readonly attacks:Record<ArmorFacing,number>;readonly hits:Record<ArmorFacing,number>;readonly armorDamage:Record<ArmorFacing,number>;readonly timeToSide?:number;readonly timeToRear?:number;readonly longestSide:number;readonly longestRear:number;readonly meaningfulFlank:boolean;readonly angleErrors:readonly number[];readonly accumulatedRotation:number;readonly averageAngularVelocity:number;readonly movementFacingError:readonly number[];readonly movementAttackerError:readonly number[];readonly initialDistance:number;readonly finalDistance:number;readonly retreatDistanceGain:number;readonly rngDraws:number;readonly eventHash:string;readonly stateHash:string;}
export function runStage10c(spec:Stage10cSpec):Stage10cResult{
  const config=createStage10bConfiguration(spec.seed,"light",spec.defenderTurnId,spec.orientation,"OPEN"),match=initializeMatch(config,2,8,true);while(match.phase!==MatchPhase.ACTIVE)stepMatch(match,{fireControlMode:"NONE"});
  const a=match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:attacker"))!,d=match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:defender"))!;a.ai.nextDecisionTick=Number.MAX_SAFE_INTEGER;d.ai.nextDecisionTick=Number.MAX_SAFE_INTEGER;
  const sectorTicks=blank(),attacks=blank(),hits=blank(),armorDamage=blank(),angleErrors:number[]=[],movementFacingError:number[]=[],movementAttackerError:number[]=[];let sideStreak=0,rearStreak=0,longestSide=0,longestRear=0,firstSide:number|undefined,firstRear:number|undefined,rotation=0,previousFacing=d.facingRadians!,seen=match.events.length,flankFire=false;const initialDistance=distance(a.position!,d.position!);
  for(let tick=0;tick<EXPERIMENT_ACTIVE_TICKS&&a.lifecycle==="ACTIVE"&&d.lifecycle==="ACTIVE";tick++){
    const phase=Math.min(2,Math.floor(tick/(EXPERIMENT_ACTIVE_TICKS/3))),desired=( ["FRONT","LEFT","REAR"] as const)[phase]!;
    if(tick%15===0){setMovementObjective(match,a.id,defenderRelativePoint(d,desired,18));const objective=defenderObjective(spec.policy,d,a,spec.orientation);if(objective)setMovementObjective(match,d.id,objective);else delete d.navigation;}
    const sector=classifyAttackFacing(d.position!,d.facingRadians!,a.position!,a.position!);sectorTicks[sector]++;angleErrors.push(frontAngleError(d,a));
    const isSide=sector==="LEFT"||sector==="RIGHT";sideStreak=isSide?sideStreak+1:0;rearStreak=sector==="REAR"?rearStreak+1:0;longestSide=Math.max(longestSide,sideStreak);longestRear=Math.max(longestRear,rearStreak);if(isSide&&firstSide===undefined)firstSide=tick;if(sector==="REAR"&&firstRear===undefined)firstRear=tick;
    const before=new Set(match.attacks.map(x=>x.id));stepMatch(match,{fireControlMode:"SCRIPTED",firingRequests:[...requests(a,d),...requests(d,a)]});const launched=match.attacks.filter(x=>!before.has(x.id)&&x.attackerId===a.id);attacks[sector]+=launched.length;if((isSide||sector==="REAR")&&launched.length)flankFire=true;
    for(const event of match.events.slice(seen)){const p=event.payload as any;if(event.type==="ATTACK_HIT"&&p.attackerId===a.id)hits[p.facing as ArmorFacing]++;if(event.type==="ARMOR_DAMAGED"&&p.attackerId===a.id)armorDamage[p.facing as ArmorFacing]+=p.amountApplied;}seen=match.events.length;
    rotation+=Math.abs(normalizeAngleRadians(d.facingRadians!-previousFacing));previousFacing=d.facingRadians!;const speed=Math.hypot(d.velocity?.x??0,d.velocity?.y??0);if(speed>0.05){const movement=Math.atan2(d.velocity!.y,d.velocity!.x),bearing=Math.atan2(a.position!.y-d.position!.y,a.position!.x-d.position!.x);movementFacingError.push(Math.abs(normalizeAngleRadians(movement-d.facingRadians!)));movementAttackerError.push(Math.abs(normalizeAngleRadians(movement-bearing)));}
  }
  const finalDistance=distance(a.position!,d.position!),ticks=Object.values(sectorTicks).reduce((s,x)=>s+x,0);return{spec,sectorTicks,attacks,hits,armorDamage,...(firstSide===undefined?{}:{timeToSide:firstSide}),...(firstRear===undefined?{}:{timeToRear:firstRear}),longestSide,longestRear,meaningfulFlank:(longestSide>=MEANINGFUL_FLANK_TICKS||longestRear>=MEANINGFUL_FLANK_TICKS)&&flankFire,angleErrors,accumulatedRotation:rotation,averageAngularVelocity:rotation/Math.max(1,ticks)*60,movementFacingError,movementAttackerError,initialDistance,finalDistance,retreatDistanceGain:finalDistance-initialDistance,rngDraws:match.rngDrawCount,eventHash:canonicalSha256(match.events),stateHash:canonicalSha256({tick:match.tick,phase:match.phase,combatants:match.combatants,attacks:match.attacks,projectiles:match.projectiles,rngState:match.rngState,rngDrawCount:match.rngDrawCount})};
}
export function stage10cHash(value:unknown){return canonicalSha256(value);}
