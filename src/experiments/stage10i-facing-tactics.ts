import { distance, normalizeAngleRadians } from "../arena/geometry.js";
import { hasDirectLineOfSight } from "../arena/line-of-sight.js";
import { maximumSpeed, setMovementObjective, stepMovement } from "../arena/movement.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import { stepThermal } from "../combat/thermal-update.js";
import { gatherFiringIntents } from "../combat/firing.js";
import { advanceAndResolveAttacks, commitFiringIntents } from "../combat/attacks.js";
import { finalizeCombatOutcome } from "../combat/damage.js";
import { classifyAttackFacing } from "../combat/directional-armor.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import type { ArmorFacing } from "../domain/armor.js";
import type { CombatantState } from "../domain/combatant.js";
import { asId } from "../domain/ids.js";
import { MatchPhase, type MatchConfiguration } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import type { GameEvent } from "../domain/event.js";
import { createStage10bConfiguration, EXPERIMENT_ACTIVE_TICKS, MEANINGFUL_FLANK_TICKS, STAGE10B_SPEEDS, STAGE10B_TURNS } from "./stage10b-flanking.js";
import { stepExperimentalReverse,stepExperimentalSharedAuthority,type SharedAuthorityStepResult } from "./stage10e-reverse-navigation.js";
import { constructValidatedRoute, type ValidatedRoute } from "./stage10h-route-validity.js";

export const STAGE10I_SCHEMA = "stage10i-facing-tactics-v1" as const;
export const STAGE10I_MODES = Object.freeze(["ENGAGE_FRONTALLY", "ANGULAR_ATTACK", "FACING_DEFENSE", "RECOVER_REASSESS"] as const);
export type Stage10iMode = typeof STAGE10I_MODES[number];
export type Stage10iCapability = "light" | "medium" | "assault";
export type Stage10iTerrain = "OPEN" | "OBSTACLE_ADJACENT" | "BOUNDARY_ADJACENT" | "CONGESTION";
export type Stage10iFlank = "CW" | "CCW";
export type Stage10iDefenseModel = "CURRENT_STAGE10E" | "ORDINARY_MOVEMENT_COUPLED" | "TURN_LIMITED_TRANSLATION_COUPLED" | "PHYSICALLY_CONSTRAINED_FACING_DEFENSE";
export type Stage10mDefenseAction = "FACING_HOLD" | "BACKPEDAL" | "TURN_REPOSITION" | "FACING_RECOVERY";
export type Stage10nRouteSource = "EXISTING_STAGE10I_ROUTE" | "PRECONSTRUCTED_VALID_ANGULAR_ROUTE";
export type Stage10oRecoveryMode = "CURRENT_STATIONARY_RECOVERY" | "TRANSLATION_OPPORTUNITY_COST_RECOVERY" | "SHARED_TURN_TRANSLATION_AUTHORITY" | "PRODUCTION_COUPLED_REPOSITION_ONLY";

export const STAGE10I_POLICY = Object.freeze({
  decisionIntervalTicks: 15,
  minimumCommitmentTicks: 60,
  maximumRouteCommitmentTicks: 300,
  staleCenterDistance: 12,
  staleFacingRadians: Math.PI / 2,
  noProgressTicks: 120,
  shortRoutePoints: 4,
  angularMinimumSpeed: 5,
  defenseMaximumSpeed: 4,
  angularMaximumDistance: 42,
} as const);

export interface Stage10iPolicyInput {
  readonly hasPerceivedTarget: boolean;
  readonly distanceToTarget: number;
  readonly ownMaximumSpeed: number;
  readonly currentSector: ArmorFacing;
  readonly routeAvailable: boolean;
  readonly routeCost: number;
  readonly routeLength: number;
  readonly ownFrontArmor: number;
  readonly ownRearArmor: number;
  readonly commitmentRemaining: number;
  readonly currentMode: Stage10iMode;
}
export interface Stage10iDecision {
  readonly mode: Stage10iMode;
  readonly reason: "NO_TARGET" | "COMMITMENT" | "ANGULAR_CAPABILITY" | "FACING_PRESERVATION" | "ORDINARY_ENGAGEMENT" | "ROUTE_UNAVAILABLE";
  readonly angularEligible: boolean;
  readonly facingDefenseEligible: boolean;
}

/** Pure experiment policy. It receives copied own/perceived geometry only; no CombatantState reference. */
export function evaluateStage10iPolicy(input: Stage10iPolicyInput): Stage10iDecision {
  if (!input.hasPerceivedTarget) return { mode: "RECOVER_REASSESS", reason: "NO_TARGET", angularEligible: false, facingDefenseEligible: false };
  if (input.commitmentRemaining > 0 && (input.currentMode === "ANGULAR_ATTACK" || input.currentMode === "FACING_DEFENSE")) {
    return { mode: input.currentMode, reason: "COMMITMENT", angularEligible: input.currentMode === "ANGULAR_ATTACK", facingDefenseEligible: input.currentMode === "FACING_DEFENSE" };
  }
  const angularEligible = input.ownMaximumSpeed >= STAGE10I_POLICY.angularMinimumSpeed && input.distanceToTarget <= STAGE10I_POLICY.angularMaximumDistance && input.routeAvailable && input.routeLength > 0 && Number.isFinite(input.routeCost);
  if (angularEligible && input.currentSector === "FRONT") return { mode: "ANGULAR_ATTACK", reason: "ANGULAR_CAPABILITY", angularEligible, facingDefenseEligible: false };
  const facingDefenseEligible = input.ownMaximumSpeed <= STAGE10I_POLICY.defenseMaximumSpeed && input.ownFrontArmor > input.ownRearArmor;
  if (facingDefenseEligible) return { mode: "FACING_DEFENSE", reason: "FACING_PRESERVATION", angularEligible, facingDefenseEligible };
  return { mode: "ENGAGE_FRONTALLY", reason: input.routeAvailable ? "ORDINARY_ENGAGEMENT" : "ROUTE_UNAVAILABLE", angularEligible, facingDefenseEligible };
}

export type Stage10iStaleness = "CENTER_DISPLACED" | "TARGET_ROTATED" | "COMMITMENT_EXPIRED" | "NO_PROGRESS" | "ROUTE_INVALID";
export function stage10iRouteStaleness(input: { centerDisplacement: number; targetRotation: number; ageTicks: number; noProgressTicks: number; routeValid: boolean }): Stage10iStaleness | undefined {
  if (!input.routeValid) return "ROUTE_INVALID";
  if (input.centerDisplacement > STAGE10I_POLICY.staleCenterDistance) return "CENTER_DISPLACED";
  if (input.targetRotation > STAGE10I_POLICY.staleFacingRadians) return "TARGET_ROTATED";
  if (input.ageTicks >= STAGE10I_POLICY.maximumRouteCommitmentTicks) return "COMMITMENT_EXPIRED";
  if (input.noProgressTicks >= STAGE10I_POLICY.noProgressTicks) return "NO_PROGRESS";
  return undefined;
}

export interface Stage10iSpec {
  readonly seed: string;
  readonly firstCapability: Stage10iCapability;
  readonly secondCapability: Stage10iCapability;
  readonly reverseRatio: 0 | 0.25 | 0.4 | 0.5;
  readonly terrain: Stage10iTerrain;
  readonly flank: Stage10iFlank;
  readonly defenseModel?: Stage10iDefenseModel;
  readonly routeSource?: Stage10nRouteSource;
  readonly recoveryMode?: Stage10oRecoveryMode;
  /** Experiment-only route geometry override; omitted by every historical and production caller. */
  readonly experimentalOrbitRadius?: number;
}

interface RouteState { route: ValidatedRoute; points: readonly Vector2[]; index: number; createdTick: number; center: Vector2; targetFacing: number; previousPosition: Vector2; noProgress: number; }
interface ActorDiagnostic {
  mode: Stage10iMode; modeSince: number; modeTicks: Record<Stage10iMode, number>; transitions: number; decisions: number; reasons: Record<string, number>;
  angularAttempts: number; routesConstructed: number; routesCompleted: number; routesRegenerated: number; regenerationReasons: Record<string, number>; routeFailures: number;
  timeToSide?: number; timeToRear?: number; longestSide: number; longestRear: number; sideRun: number; rearRun: number;
  reverseTicks: number; reverseDistance: number; reverseRejected: number; travel: number; shotsByMode: Record<Stage10iMode, number>; hitsByMode: Record<Stage10iMode, number>; damageByMode: Record<Stage10iMode, number>;
  incomingAttacks: Record<ArmorFacing, number>; incomingHits: Record<ArmorFacing, number>; incomingArmorDamage: Record<ArmorFacing, number>; incomingStructureDamage: Record<ArmorFacing, number>; facingTicks: Record<ArmorFacing, number>; heatIntegral: number;
  decisionTrace: { tick: number; previousMode: Stage10iMode; mode: Stage10iMode; reason: Stage10iDecision["reason"]; perceivedTarget: boolean; targetRelativeSector: ArmorFacing; routeAvailable: boolean; routeCost: number | null; routeLength: number; reverseSelected: boolean; reverseRatio: number; terrainRejection?: string; commitmentRemaining: number }[];
}
const modes = (): Record<Stage10iMode, number> => ({ ENGAGE_FRONTALLY: 0, ANGULAR_ATTACK: 0, FACING_DEFENSE: 0, RECOVER_REASSESS: 0 });
const faces = (): Record<ArmorFacing, number> => ({ FRONT: 0, LEFT: 0, RIGHT: 0, REAR: 0 });
const diagnostic = (): ActorDiagnostic => ({ mode: "ENGAGE_FRONTALLY", modeSince: 0, modeTicks: modes(), transitions: 0, decisions: 0, reasons: {}, angularAttempts: 0, routesConstructed: 0, routesCompleted: 0, routesRegenerated: 0, regenerationReasons: {}, routeFailures: 0, longestSide: 0, longestRear: 0, sideRun: 0, rearRun: 0, reverseTicks: 0, reverseDistance: 0, reverseRejected: 0, travel: 0, shotsByMode: modes(), hitsByMode: modes(), damageByMode: modes(), incomingAttacks: faces(), incomingHits: faces(), incomingArmorDamage: faces(), incomingStructureDamage: faces(), facingTicks: faces(), heatIntegral: 0, decisionTrace: [] });
const capability = (id: Stage10iCapability) => ({ speed: STAGE10B_SPEEDS.find(x => x.id === id)!.value, turn: STAGE10B_TURNS.find(x => x.id === id)!.value });

function configuration(spec: Stage10iSpec): MatchConfiguration {
  const base = createStage10bConfiguration(spec.seed, spec.firstCapability, spec.secondCapability, "FORWARD", "OPEN");
  const second = capability(spec.secondCapability);
  const combatants = base.combatants.map((c, index) => index === 1 ? { ...c, buildDefinitionId: asId<"BuildDefinitionId">(`stage10i:combatant:${spec.secondCapability}`), chassis: { ...c.chassis, relativeSpeed: second.speed, relativeTurnRate: second.turn } } : { ...c, buildDefinitionId: asId<"BuildDefinitionId">(`stage10i:combatant:${spec.firstCapability}`) });
  if (spec.terrain !== "CONGESTION") return { ...base, combatants };
  const source = structuredClone(combatants[1]!);
  const blockers = [3, 4].map(n => ({ ...structuredClone(source), id: asId<"CombatantId">(`combatant-0${n}`), buildDefinitionId: asId<"BuildDefinitionId">(`stage10i:blocker:${n}`), equipment: [], weaponGroups: [] }));
  return { ...base, combatants: [...combatants, ...blockers] };
}
function place(spec: Stage10iSpec, first: CombatantState, second: CombatantState, blockers: CombatantState[]) {
  first.position = { x: -24, y: 25 }; first.facingRadians = 0; second.position = { x: 0, y: 25 }; second.facingRadians = Math.PI;
  if (spec.terrain === "OBSTACLE_ADJACENT") { first.position = { x: -42, y: 0 }; second.position = { x: -12, y: 0 }; }
  if (spec.terrain === "BOUNDARY_ADJACENT") { first.position = { x: 28, y: 24 }; second.position = { x: 54.2, y: 24 }; }
  if (spec.terrain === "CONGESTION") { first.position = { x: 24, y: 25 }; first.facingRadians = Math.PI; second.position = { x: 0, y: 25 }; second.facingRadians = 0; blockers[0]!.position = { x: -5, y: 29 }; blockers[1]!.position = { x: -5, y: 21 }; }
  first.velocity = second.velocity = { x: 0, y: 0 }; for (const b of blockers) { b.velocity = { x: 0, y: 0 }; delete b.navigation; }
}
const requests = (a: CombatantState, b: CombatantState) => a.weaponGroups.map(g => ({ attackerId: a.id, targetId: b.id, weaponGroupId: g.id }));
const routeCost = (r: ValidatedRoute) => r.candidates.filter(x => x.pathValid).reduce((s, x) => s + x.pathLength, 0);
function makeRoute(match: any, actor: CombatantState, target: CombatantState, flank: Stage10iFlank, tick: number,routeSource:Stage10nRouteSource="EXISTING_STAGE10I_ROUTE",orbitRadius?:number): RouteState | undefined {
  const route = constructValidatedRoute(match.configuration.arena, actor.position!, actor.configuration.chassis.collisionRadius, target.position!, target.facingRadians!, flank,orbitRadius);
  const points = routeSource==="PRECONSTRUCTED_VALID_ANGULAR_ROUTE"?route.waypoints:route.waypoints.slice(0, STAGE10I_POLICY.shortRoutePoints);
  return route.constructible && points.length >= 3 ? { route, points, index: 0, createdTick: tick, center: { ...target.position! }, targetFacing: target.facingRadians!, previousPosition: { ...actor.position! }, noProgress: 0 } : undefined;
}
function stateHash(match: any) { return canonicalSha256({ tick: match.tick, phase: match.phase, combatants: match.combatants, attacks: match.attacks, projectiles: match.projectiles, rngState: match.rngState, rngDrawCount: match.rngDrawCount }); }

export interface Stage10iResult { readonly spec: Stage10iSpec; readonly ticks: number; readonly combatants: readonly ActorDiagnostic[]; readonly counterplay: "ATTACKER_WINS_ANGLE" | "DEFENDER_DENIES_ANGLE" | "TERRAIN_DENIES_ROUTE" | "ATTACKER_ABANDONS" | "DEFENDER_LOSES_PRESENTATION" | "AMBIGUOUS"; readonly rngDraws: number; readonly eventHash: string; readonly stateHash: string; }

export interface Stage10iObservation {
  readonly tick: number; readonly localTick: number; readonly actorIndex: 0 | 1; readonly mode: Stage10iMode; readonly modeSince: number;
  readonly actorPosition: Vector2; readonly actorFacing: number; readonly actorVelocity: Vector2; readonly targetPosition: Vector2; readonly targetFacing: number; readonly targetVelocity: Vector2;
  readonly presentationSector: ArmorFacing; readonly presentationError: number; readonly distance: number; readonly los: boolean; readonly availableTurnRate: number;
  readonly objective?: Vector2; readonly routePoint?: Vector2; readonly routeIndex?: number; readonly routeLength?: number; readonly routeAge?: number; readonly routeCenter?: Vector2;
  readonly reverseDisplacement: number; readonly reverseReason?: string; readonly navigationBlockedTicks: number; readonly navigationReplans: number;
  readonly defenseAction?: Stage10mDefenseAction;
  readonly sharedAuthority?: Readonly<Pick<SharedAuthorityStepResult,"rotationFraction"|"translationFraction"|"availableTurn"|"actualTurn"|"availableTranslation"|"forfeitedTranslation">>;
}
export type Stage10iObserver = (sample: Readonly<Stage10iObservation>) => void;
export interface Stage10iEventObservation { readonly event: GameEvent<unknown>; readonly attackerIndex?:0|1; readonly targetIndex?:0|1; readonly targetPresentationSector?:ArmorFacing; readonly targetNonFrontRun:number; }
export type Stage10iEventObserver=(sample:Readonly<Stage10iEventObservation>)=>void;

export function runStage10i(spec: Stage10iSpec, observer?: Stage10iObserver,eventObserver?:Stage10iEventObserver): Stage10iResult {
  const match = initializeMatch(configuration(spec), spec.terrain === "CONGESTION" ? 4 : 2, 8, true);
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match, { fireControlMode: "NONE" });
  const actors = match.combatants.filter(c => c.configuration.buildDefinitionId.startsWith("stage10i:combatant"));
  const blockers = match.combatants.filter(c => c.configuration.buildDefinitionId.startsWith("stage10i:blocker"));
  const [first, second] = actors as [CombatantState, CombatantState]; place(spec, first, second, blockers);
  for (const c of match.combatants) c.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  const ds = [diagnostic(), diagnostic()], routes: (RouteState | undefined)[] = [undefined, undefined], previous = [{ ...first.position! }, { ...second.position! }], physical = [{ action: "FACING_HOLD" as Stage10mDefenseAction, ticks: 0, rejected: 0 }, { action: "FACING_HOLD" as Stage10mDefenseAction, ticks: 0, rejected: 0 }];
  const defenseModel=spec.defenseModel??"CURRENT_STAGE10E";
  const recoveryMode=spec.recoveryMode??"CURRENT_STATIONARY_RECOVERY";
  let seen = match.events.length, ticks = 0;
  for (let localTick = 0; localTick < EXPERIMENT_ACTIVE_TICKS && first.lifecycle === "ACTIVE" && second.lifecycle === "ACTIVE"; localTick++) {
    match.tick++; ticks++; const pair: [CombatantState, CombatantState][] = [[first, second], [second, first]], reverseSteps: ({ displacement: number; reason?: string } | undefined)[] = [undefined, undefined],sharedSteps:(SharedAuthorityStepResult|undefined)[]=[undefined,undefined];
    for (let i = 0; i < 2; i++) {
      const [actor, target] = pair[i]!, d = ds[i]!; let route = routes[i];
      const sector = classifyAttackFacing(target.position!, target.facingRadians!, actor.position!, actor.position!);
      const visible = hasDirectLineOfSight(match.configuration.arena, actor.position!, target.position!);
      if (localTick % STAGE10I_POLICY.decisionIntervalTicks === 0) {
        if (!route && visible) { route = makeRoute(match, actor, target, i === 0 ? spec.flank : spec.flank === "CW" ? "CCW" : "CW", match.tick,spec.routeSource,spec.experimentalOrbitRadius); if (route) d.routesConstructed++; }
        const commitmentRemaining = Math.max(0, STAGE10I_POLICY.minimumCommitmentTicks - (match.tick - d.modeSince)), previousMode = d.mode;
        const decision = evaluateStage10iPolicy({ hasPerceivedTarget: visible || route !== undefined, distanceToTarget: visible ? distance(actor.position!, target.position!) : Infinity, ownMaximumSpeed: maximumSpeed(actor), currentSector: sector, routeAvailable: route !== undefined, routeCost: route ? routeCost(route.route) : Infinity, routeLength: route?.points.length ?? 0, ownFrontArmor: actor.armorSections.FRONT, ownRearArmor: actor.armorSections.REAR, commitmentRemaining, currentMode: d.mode });
        d.decisionTrace.push({ tick: match.tick, previousMode, mode: decision.mode, reason: decision.reason, perceivedTarget: visible || route !== undefined, targetRelativeSector: sector, routeAvailable: route !== undefined, routeCost: route ? routeCost(route.route) : null, routeLength: route?.points.length ?? 0, reverseSelected: decision.mode === "FACING_DEFENSE" && spec.reverseRatio > 0, reverseRatio: spec.reverseRatio, ...(route?.route.failure ? { terrainRejection: route.route.failure } : {}), commitmentRemaining });
        d.decisions++; d.reasons[decision.reason] = (d.reasons[decision.reason] ?? 0) + 1;
        if (decision.mode !== d.mode) { d.mode = decision.mode; d.modeSince = match.tick; d.transitions++; if (d.mode === "ANGULAR_ATTACK") d.angularAttempts++; }
        routes[i] = d.mode === "ANGULAR_ATTACK" ? route : undefined;
      }
      route = routes[i];
      if (d.mode === "ANGULAR_ATTACK" && route) {
        const stale = stage10iRouteStaleness({ centerDisplacement: spec.routeSource==="PRECONSTRUCTED_VALID_ANGULAR_ROUTE"?0:visible ? distance(route.center, target.position!) : 0, targetRotation: spec.routeSource==="PRECONSTRUCTED_VALID_ANGULAR_ROUTE"?0:visible ? Math.abs(normalizeAngleRadians(target.facingRadians! - route.targetFacing)) : 0, ageTicks: spec.routeSource==="PRECONSTRUCTED_VALID_ANGULAR_ROUTE"?0:match.tick - route.createdTick, noProgressTicks: route.noProgress, routeValid: route.index < route.points.length });
        if (stale) { d.routesRegenerated++; d.regenerationReasons[stale] = (d.regenerationReasons[stale] ?? 0) + 1; delete actor.navigation; routes[i] = makeRoute(match, actor, target, i === 0 ? spec.flank : spec.flank === "CW" ? "CCW" : "CW", match.tick,spec.routeSource,spec.experimentalOrbitRadius); if (routes[i]) d.routesConstructed++; else { d.routeFailures++; d.mode = "RECOVER_REASSESS"; d.modeSince = match.tick; } }
        const active = routes[i]; if (active) { const point = active.points[active.index]!; if (!actor.navigation || distance(actor.navigation.objective, point) > 1e-9) { if (!setMovementObjective(match, actor.id, point)) { d.routeFailures++; routes[i] = undefined; d.mode = "RECOVER_REASSESS"; d.modeSince = match.tick; } } }
      } else if (d.mode === "ENGAGE_FRONTALLY") setMovementObjective(match, actor.id, { ...target.position! });
      else if(d.mode==="FACING_DEFENSE"&&defenseModel==="ORDINARY_MOVEMENT_COUPLED")setMovementObjective(match,actor.id,{...target.position!});
      else if(d.mode==="FACING_DEFENSE"&&defenseModel==="TURN_LIMITED_TRANSLATION_COUPLED"){const dx=actor.position!.x-target.position!.x,dy=actor.position!.y-target.position!.y,len=Math.hypot(dx,dy)||1;setMovementObjective(match,actor.id,{x:actor.position!.x+dx/len*15,y:actor.position!.y+dy/len*15});}
      else if(d.mode==="FACING_DEFENSE"&&defenseModel==="PHYSICALLY_CONSTRAINED_FACING_DEFENSE"&&(physical[i]!.action==="TURN_REPOSITION"||recoveryMode==="PRODUCTION_COUPLED_REPOSITION_ONLY")){const dx=actor.position!.x-target.position!.x,dy=actor.position!.y-target.position!.y,len=Math.hypot(dx,dy)||1;setMovementObjective(match,actor.id,{x:actor.position!.x+dx/len*10,y:actor.position!.y+dy/len*10});}
      else delete actor.navigation;
    }
    for (const b of blockers) delete b.navigation;
    stepMovement(match);
    for (let i = 0; i < 2; i++) {
      const [actor, target] = pair[i]!, d = ds[i]!, moved = distance(previous[i]!, actor.position!); d.travel += moved; previous[i] = { ...actor.position! }; const route = routes[i];
      if (route) { route.noProgress = moved < 1e-6 ? route.noProgress + 1 : 0; route.previousPosition = { ...actor.position! }; const point = route.points[route.index]!; if (distance(actor.position!, point) <= MOVEMENT_CONFIG.waypointTolerance) { route.index++; delete actor.navigation; if (route.index >= route.points.length) { d.routesCompleted++; routes[i] = undefined; d.mode = "ENGAGE_FRONTALLY"; d.modeSince = match.tick; } } }
      if (d.mode === "FACING_DEFENSE"&&defenseModel==="CURRENT_STAGE10E" && hasDirectLineOfSight(match.configuration.arena, actor.position!, target.position!)) { delete actor.navigation; const rr = stepExperimentalReverse(match, actor, target, spec.reverseRatio); reverseSteps[i] = { displacement: rr.displacement, reason: rr.reason }; d.reverseTicks++; d.reverseDistance += rr.displacement; if (rr.displacement === 0 && spec.reverseRatio > 0) d.reverseRejected++; }
      if(d.mode==="FACING_DEFENSE"&&defenseModel==="PHYSICALLY_CONSTRAINED_FACING_DEFENSE"&&recoveryMode==="SHARED_TURN_TRANSLATION_AUTHORITY"&&hasDirectLineOfSight(match.configuration.arena,actor.position!,target.position!)){delete actor.navigation;const rr=stepExperimentalSharedAuthority(match,actor,target,spec.reverseRatio);sharedSteps[i]=rr;reverseSteps[i]={displacement:rr.displacement,reason:rr.reason};d.reverseTicks++;d.reverseDistance+=rr.displacement;if(rr.reason!=="NONE")d.reverseRejected++;}
      if(d.mode==="FACING_DEFENSE"&&defenseModel==="PHYSICALLY_CONSTRAINED_FACING_DEFENSE"&&recoveryMode!=="PRODUCTION_COUPLED_REPOSITION_ONLY"&&recoveryMode!=="SHARED_TURN_TRANSLATION_AUTHORITY"&&hasDirectLineOfSight(match.configuration.arena,actor.position!,target.position!)){const p=physical[i]!,bearing=Math.atan2(target.position!.y-actor.position!.y,target.position!.x-actor.position!.x),error=Math.abs(normalizeAngleRadians(bearing-actor.facingRadians!)),perTick=actor.configuration.chassis.relativeTurnRate*MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint/match.configuration.rules.tickRate;if(p.action==="TURN_REPOSITION"){p.ticks++;if(p.ticks>=30){p.action="FACING_RECOVERY";p.ticks=0;delete actor.navigation;}}else{delete actor.navigation;const aligned=error<=perTick*.5,ratio=p.action==="BACKPEDAL"&&aligned?spec.reverseRatio:0,rr=stepExperimentalReverse(match,actor,target,ratio);reverseSteps[i]={displacement:rr.displacement,reason:rr.reason};d.reverseTicks++;d.reverseDistance+=rr.displacement;if(ratio>0&&rr.displacement===0){d.reverseRejected++;p.rejected++;}else if(rr.displacement>0)p.rejected=0;if((p.action==="FACING_RECOVERY"||p.action==="FACING_HOLD")&&aligned){p.action=spec.reverseRatio>0?"BACKPEDAL":"FACING_HOLD";p.ticks=0;}else if((p.action==="BACKPEDAL"||p.action==="FACING_HOLD")&&!aligned){p.action="FACING_RECOVERY";p.ticks=0;}else if(p.action==="BACKPEDAL"&&p.rejected>=30){p.action="TURN_REPOSITION";p.ticks=0;p.rejected=0;}}}
      d.modeTicks[d.mode]++; d.heatIntegral += actor.heat.current;
      const incomingFace = classifyAttackFacing(actor.position!, actor.facingRadians!, target.position!, target.position!); d.facingTicks[incomingFace]++;
      if (incomingFace === "REAR") { d.rearRun++; d.sideRun = 0; if (d.timeToRear === undefined) d.timeToRear = localTick; } else if (incomingFace === "LEFT" || incomingFace === "RIGHT") { d.sideRun++; d.rearRun = 0; if (d.timeToSide === undefined) d.timeToSide = localTick; } else { d.sideRun = d.rearRun = 0; }
      d.longestSide = Math.max(d.longestSide, d.sideRun); d.longestRear = Math.max(d.longestRear, d.rearRun);
      if (observer) { const active = routes[i], bearing = Math.atan2(target.position!.y - actor.position!.y, target.position!.x - actor.position!.x); observer(Object.freeze({ tick: match.tick, localTick, actorIndex: i as 0 | 1, mode: d.mode, modeSince: d.modeSince, actorPosition: Object.freeze({ ...actor.position! }), actorFacing: actor.facingRadians!, actorVelocity: Object.freeze({ ...(actor.velocity ?? { x: 0, y: 0 }) }), targetPosition: Object.freeze({ ...target.position! }), targetFacing: target.facingRadians!, targetVelocity: Object.freeze({ ...(target.velocity ?? { x: 0, y: 0 }) }), presentationSector: incomingFace, presentationError: Math.abs(normalizeAngleRadians(bearing - actor.facingRadians!)), distance: distance(actor.position!, target.position!), los: hasDirectLineOfSight(match.configuration.arena, actor.position!, target.position!), availableTurnRate: actor.configuration.chassis.relativeTurnRate * MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint, ...(actor.navigation ? { objective: Object.freeze({ ...actor.navigation.objective }), navigationBlockedTicks: actor.navigation.diagnostics.blockedTicks, navigationReplans: actor.navigation.diagnostics.replans } : { navigationBlockedTicks: 0, navigationReplans: 0 }), ...(active ? { routePoint: Object.freeze({ ...active.points[active.index]! }), routeIndex: active.index, routeLength: active.points.length, routeAge: match.tick - active.createdTick, routeCenter: Object.freeze({ ...active.center }) } : {}), reverseDisplacement: reverseSteps[i]?.displacement ?? 0, ...(reverseSteps[i]?.reason ? { reverseReason: reverseSteps[i]!.reason } : {}), ...(defenseModel==="PHYSICALLY_CONSTRAINED_FACING_DEFENSE"&&d.mode==="FACING_DEFENSE"?{defenseAction:recoveryMode==="PRODUCTION_COUPLED_REPOSITION_ONLY"?"TURN_REPOSITION":physical[i]!.action}:{}),...(sharedSteps[i]?{sharedAuthority:Object.freeze({rotationFraction:sharedSteps[i]!.rotationFraction,translationFraction:sharedSteps[i]!.translationFraction,availableTurn:sharedSteps[i]!.availableTurn,actualTurn:sharedSteps[i]!.actualTurn,availableTranslation:sharedSteps[i]!.availableTranslation,forfeitedTranslation:sharedSteps[i]!.forfeitedTranslation})}:{}) })); }
    }
    stepThermal(match); const before = new Set(match.attacks.map((x: any) => x.id)); const intents = gatherFiringIntents(match, [...requests(first, second), ...requests(second, first)]); commitFiringIntents(match, intents);
    for (const attack of match.attacks.filter((x: any) => !before.has(x.id))) { const ai = attack.attackerId === first.id ? 0 : 1, ti = ai === 0 ? 1 : 0, face = classifyAttackFacing(pair[ti]![0].position!, pair[ti]![0].facingRadians!, attack.origin, attack.origin); ds[ai]!.shotsByMode[ds[ai]!.mode]++; ds[ti]!.incomingAttacks[face]++; }
    advanceAndResolveAttacks(match); finalizeCombatOutcome(match);
    for (const event of match.events.slice(seen)) { const p = event.payload as any; const ai = p.attackerId === first.id ? 0 : p.attackerId === second.id ? 1 : -1, ti = p.targetId === first.id ? 0 : p.targetId === second.id ? 1 : -1; if (event.type === "ATTACK_HIT" && ai >= 0) { ds[ai]!.hitsByMode[ds[ai]!.mode]++; if (ti >= 0) ds[ti]!.incomingHits[p.facing as ArmorFacing]++; } if ((event.type === "ARMOR_DAMAGED" || event.type === "STRUCTURE_DAMAGED") && ai >= 0) { ds[ai]!.damageByMode[ds[ai]!.mode] += p.amountApplied; if (ti >= 0) (event.type === "ARMOR_DAMAGED" ? ds[ti]!.incomingArmorDamage : ds[ti]!.incomingStructureDamage)[p.facing as ArmorFacing] += p.amountApplied; }if(eventObserver){const target=ti>=0?ds[ti]:undefined,sector=ti>=0?classifyAttackFacing(pair[ti]![0].position!,pair[ti]![0].facingRadians!,pair[ai>=0?ai:ti]![0].position!,pair[ai>=0?ai:ti]![0].position!):undefined;eventObserver(Object.freeze({event,...(ai>=0?{attackerIndex:ai as 0|1}:{}),...(ti>=0?{targetIndex:ti as 0|1}:{}),...(sector?{targetPresentationSector:sector}:{}),targetNonFrontRun:target?.mode==="FACING_DEFENSE"?Math.max(target.sideRun,target.rearRun):0}));}} seen = match.events.length;
  }
  const a = ds[0]!, b = ds[1]!, routeDenied = a.angularAttempts === 0 && (a.reasons.ROUTE_UNAVAILABLE ?? 0) > 0, won = a.longestSide >= MEANINGFUL_FLANK_TICKS || a.longestRear >= MEANINGFUL_FLANK_TICKS, defended = b.modeTicks.FACING_DEFENSE > 0;
  const counterplay = routeDenied ? "TERRAIN_DENIES_ROUTE" : won && defended ? "DEFENDER_LOSES_PRESENTATION" : won ? "ATTACKER_WINS_ANGLE" : a.routesRegenerated > 0 && a.routesCompleted === 0 ? "ATTACKER_ABANDONS" : defended && a.angularAttempts > 0 ? "DEFENDER_DENIES_ANGLE" : "AMBIGUOUS";
  return { spec, ticks, combatants: ds, counterplay, rngDraws: match.rngDrawCount, eventHash: canonicalSha256(match.events), stateHash: stateHash(match) };
}

export function stage10iHash(value: unknown) { return canonicalSha256(value); }
