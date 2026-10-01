import { distance, GEOMETRY_EPSILON, normalizeAngleRadians } from "../arena/geometry.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { BalancedTacticalMode } from "../domain/ai-state.js";
import type { CombatantState } from "../domain/combatant.js";
import { MatchPhase } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";

export const COMBAT_BASELINE_CERTIFICATION_SCHEMA = "combat-baseline-v01-certification-v1";
export type ProgressCause = "FACING_AUTHORITY_SACRIFICE" | "TURNING_TO_PATH" | "PHYSICAL_OR_CLEARANCE" | "ANGULAR_POSITIONING" | "FACING_PRESERVATION" | "RECOVER_REASSESS" | "OTHER_INSUFFICIENT_PROGRESS";

interface Snap {
  position?: Vector2; lifecycle: string; mode: BalancedTacticalMode; target?: string;
  objective?: Vector2; route: string; moving: boolean; replans: number; blocked: number;
  authority: { rotationUsed:number; translationOpportunity:number; translationBudgetAvailable:number; translationUsed:number; translationForfeitedByFacing:number };
}

const copy=(p:Vector2|undefined)=>p===undefined?undefined:{x:p.x,y:p.y};
const samePoint=(a:Vector2|undefined,b:Vector2|undefined)=>a===undefined&&b===undefined||a!==undefined&&b!==undefined&&distance(a,b)<=1e-9;
function snap(c:CombatantState):Snap { const n=c.navigation,d=c.ai.movementAuthority; return {...(c.position===undefined?{}:{position:copy(c.position)!}),lifecycle:c.lifecycle,mode:c.ai.tactical.mode,...(c.ai.currentTargetId===undefined?{}:{target:c.ai.currentTargetId}),...(n?.objective===undefined?{}:{objective:copy(n.objective)!}),route:JSON.stringify(n?.path??[]),moving:n?.status==="MOVING",replans:n?.diagnostics.replans??0,blocked:n?.diagnostics.blockedTicks??0,authority:{rotationUsed:d.rotationUsed,translationOpportunity:d.translationOpportunity,translationBudgetAvailable:d.translationBudgetAvailable,translationUsed:d.translationUsed,translationForfeitedByFacing:d.translationForfeitedByFacing}}; }
function classifyProgress(b:Snap,a:Snap,moved:number):ProgressCause { const forfeited=a.authority.translationForfeitedByFacing-b.authority.translationForfeitedByFacing,turned=a.authority.rotationUsed-b.authority.rotationUsed;
  if(forfeited>GEOMETRY_EPSILON)return "FACING_AUTHORITY_SACRIFICE";
  if(turned>GEOMETRY_EPSILON)return "TURNING_TO_PATH";
  if(moved<=GEOMETRY_EPSILON)return "PHYSICAL_OR_CLEARANCE";
  if(b.mode==="ANGULAR_POSITIONING")return "ANGULAR_POSITIONING";
  if(b.mode==="FACING_PRESERVATION")return "FACING_PRESERVATION";
  if(b.mode==="RECOVER_REASSESS")return "RECOVER_REASSESS";
  return "OTHER_INSUFFICIENT_PROGRESS";
}
function presentation(c:CombatantState):"FRONT"|"LEFT"|"RIGHT"|"REAR"|undefined { if(c.position===undefined||c.facingRadians===undefined)return undefined; const m=c.ai.targetMemories.find(x=>x.targetId===c.ai.currentTargetId); if(m===undefined)return undefined; const bearing=Math.atan2(m.lastKnownPosition.y-c.position.y,m.lastKnownPosition.x-c.position.x),e=normalizeAngleRadians(bearing-c.facingRadians); return e>=-Math.PI/4&&e<Math.PI/4?"FRONT":e>=Math.PI/4&&e<3*Math.PI/4?"LEFT":e>=-3*Math.PI/4&&e<-Math.PI/4?"RIGHT":"REAR"; }

export function runCertificationDiagnosticMatch(seed:string){
  const match=initializeMatch(createStandardMatchConfiguration(seed)), records=new Map(match.combatants.map(c=>[c.id,{modeTicks:{FRONTAL_ENGAGEMENT:0,ANGULAR_POSITIONING:0,FACING_PRESERVATION:0,RECOVER_REASSESS:0} as Record<BalancedTacticalMode,number>,modeTransitions:0,rapidTransitions:0,commitments:[] as number[],lastMode:c.ai.tactical.mode,lastModeTick:0,modes:[] as BalancedTacticalMode[],angularAttempts:0,recoveries:0,deficitTicks:0,causes:{} as Record<string,number>,replans:0,equivalentReplans:0,changedReplans:0,usefulReplans:0,lastReplanPosition:copy(c.position),zeroStreak:0,maxZeroStreak:0,requestedTicks:0,actualTranslation:0,facingForfeit:0,presentation:{FRONT:0,LEFT:0,RIGHT:0,REAR:0},volleys:0,attacks:0,hits:0,armorDamage:0,structureDamage:0,destructions:0}])) as Map<string,any>;
  let eventCursor=0;
  while(match.phase!==MatchPhase.FINISHED){
    const before=new Map(match.combatants.map(c=>[c.id,snap(c)])); stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});
    for(const c of match.combatants){const b=before.get(c.id)!,a=snap(c),r=records.get(c.id)!;if(b.lifecycle!=="ACTIVE"||b.position===undefined)continue;const moved=a.position===undefined?0:distance(b.position,a.position);r.modeTicks[b.mode]++;r.actualTranslation+=moved;r.facingForfeit+=a.authority.translationForfeitedByFacing-b.authority.translationForfeitedByFacing;
      if(b.moving){r.requestedTicks++;if(moved<MOVEMENT_CONFIG.blockedProgressEpsilon){r.zeroStreak++;r.maxZeroStreak=Math.max(r.maxZeroStreak,r.zeroStreak);}else r.zeroStreak=0;}else r.zeroStreak=0;
      if(a.mode!==r.lastMode){const duration=match.tick-r.lastModeTick;r.commitments.push(duration);r.modeTransitions++;if(duration<=match.configuration.rules.aiDecisionIntervalTicks)r.rapidTransitions++;if(a.mode==="ANGULAR_POSITIONING")r.angularAttempts++;if(a.mode==="RECOVER_REASSESS")r.recoveries++;r.modes.push(a.mode);if(r.modes.length>6)r.modes.shift();r.lastMode=a.mode;r.lastModeTick=match.tick;}
      const deficit=Math.max(0,a.blocked-b.blocked);if(deficit>0){r.deficitTicks+=deficit;const cause=classifyProgress(b,a,moved);r.causes[cause]=(r.causes[cause]??0)+deficit;}
      const replans=Math.max(0,a.replans-b.replans);if(replans>0){r.replans+=replans;if(samePoint(b.objective,a.objective)&&b.route===a.route)r.equivalentReplans+=replans;else r.changedReplans+=replans;if(r.lastReplanPosition!==undefined&&a.position!==undefined&&distance(r.lastReplanPosition,a.position)>=MOVEMENT_CONFIG.blockedProgressEpsilon)r.usefulReplans+=replans;r.lastReplanPosition=copy(a.position);}
      const p=presentation(c);if(p!==undefined)r.presentation[p]++;
    }
    for(;eventCursor<match.events.length;eventCursor++){const e=match.events[eventCursor]!,p=e.payload as any,r=records.get(p.attackerId);if(e.type==="WEAPON_GROUP_FIRED"&&r)r.volleys++;if((e.type==="ATTACK_HIT"||e.type==="ATTACK_MISSED")&&r){r.attacks++;if(e.type==="ATTACK_HIT")r.hits++;}if(e.type==="ARMOR_DAMAGED"&&r)r.armorDamage+=p.amountApplied;if(e.type==="STRUCTURE_DAMAGED"&&r)r.structureDamage+=p.amountApplied;if(e.type==="MECH_DESTROYED"){const killer=records.get(p.attackerId);if(killer)killer.destructions++;}}
  }
  const gameplay=finalizeHeadlessMatchResult(match);const combatants=[...records.entries()].map(([combatantId,r])=>({combatantId,...r,angularRecoverLoop:r.modes.join(">").includes("ANGULAR_POSITIONING>RECOVER_REASSESS>ANGULAR_POSITIONING"),facingRecoverLoop:r.modes.join(">").includes("FACING_PRESERVATION>RECOVER_REASSESS>FACING_PRESERVATION")}));
  const diagnostic={schemaVersion:COMBAT_BASELINE_CERTIFICATION_SCHEMA,seed,combatants};return {gameplay,diagnostic,diagnosticHash:canonicalSha256(diagnostic)};
}

function add(target:Record<string,number>,source:Record<string,number>){for(const[k,v]of Object.entries(source))target[k]=(target[k]??0)+v;}
export function aggregateCertificationDiagnostics(matches:readonly ReturnType<typeof runCertificationDiagnosticMatch>[]){
  const totals={deficitTicks:0,replans:0,equivalentReplans:0,changedReplans:0,usefulReplans:0,rapidTransitions:0,modeTransitions:0,angularAttempts:0,recoveries:0,requestedTicks:0,actualTranslation:0,facingForfeit:0,pathFailures:0,hardTimeouts:0,causes:{} as Record<string,number>,modeTicks:{FRONTAL_ENGAGEMENT:0,ANGULAR_POSITIONING:0,FACING_PRESERVATION:0,RECOVER_REASSESS:0} as Record<string,number>,presentation:{FRONT:0,LEFT:0,RIGHT:0,REAR:0} as Record<string,number>,combat:{volleys:0,attacks:0,hits:0,armorDamage:0,structureDamage:0,destructions:0},pathologies:{equivalentReplanChains:0,zeroDisplacementOver180:0,rapidModeSwitches:0,angularRecoverLoops:0,facingRecoverLoops:0}};
  const summaries=matches.map(m=>{let maxZero=0,replans=0,recoveries=0,attempts=0,forfeit=0;for(const c of m.diagnostic.combatants){totals.deficitTicks+=c.deficitTicks;totals.replans+=c.replans;totals.equivalentReplans+=c.equivalentReplans;totals.changedReplans+=c.changedReplans;totals.usefulReplans+=c.usefulReplans;totals.rapidTransitions+=c.rapidTransitions;totals.modeTransitions+=c.modeTransitions;totals.angularAttempts+=c.angularAttempts;totals.recoveries+=c.recoveries;totals.requestedTicks+=c.requestedTicks;totals.actualTranslation+=c.actualTranslation;totals.facingForfeit+=c.facingForfeit;add(totals.causes,c.causes);add(totals.modeTicks,c.modeTicks);add(totals.presentation,c.presentation);for(const k of Object.keys(totals.combat))totals.combat[k as keyof typeof totals.combat]+=c[k];if(c.equivalentReplans>=3)totals.pathologies.equivalentReplanChains++;if(c.maxZeroStreak>=180)totals.pathologies.zeroDisplacementOver180++;totals.pathologies.rapidModeSwitches+=c.rapidTransitions;if(c.angularRecoverLoop)totals.pathologies.angularRecoverLoops++;if(c.facingRecoverLoop)totals.pathologies.facingRecoverLoops++;maxZero=Math.max(maxZero,c.maxZeroStreak);replans+=c.replans;recoveries+=c.recoveries;attempts+=c.angularAttempts;forfeit+=c.facingForfeit;}totals.pathFailures+=m.gameplay.telemetry.combatants.reduce((s,c)=>s+c.pathFailures,0);if(m.gameplay.finishReason==="HARD_TIMEOUT")totals.hardTimeouts++;return{seed:m.gameplay.seed,eventHash:m.gameplay.eventHash,finalStateHash:m.gameplay.finalStateHash,telemetryHash:m.gameplay.telemetryHash,rngDrawCount:m.gameplay.rngDrawCount,durationTicks:m.gameplay.durationTicks,finishReason:m.gameplay.finishReason,replans,recoveries,angularAttempts:attempts,maxZeroStreak:maxZero,facingForfeit:forfeit};});
  const rank=(key:keyof typeof summaries[number])=>[...summaries].sort((a,b)=>(b[key] as number)-(a[key] as number)||a.seed.localeCompare(b.seed))[0];const deterministic={schemaVersion:COMBAT_BASELINE_CERTIFICATION_SCHEMA,matchCount:matches.length,totals,outliers:{longest:[...summaries].sort((a,b)=>b.durationTicks-a.durationTicks||a.seed.localeCompare(b.seed))[0],mostReplans:rank("replans"),longestZero:rank("maxZeroStreak"),mostRecoveries:rank("recoveries"),mostAngular:rank("angularAttempts"),mostFacingForfeit:rank("facingForfeit")},matches:summaries};return{deterministic,analysisHash:canonicalSha256(deterministic)};
}
