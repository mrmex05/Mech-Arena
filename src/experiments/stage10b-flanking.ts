import { distance, normalizeAngleRadians } from "../arena/geometry.js";
import { hasDirectLineOfSight } from "../arena/line-of-sight.js";
import { setMovementObjective } from "../arena/movement.js";
import { BUILD_DEFINITIONS } from "../content/builds.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { instantiateBuild } from "../content/standard-benchmark.js";
import { ARMOR_FACINGS, type ArmorFacing } from "../domain/armor.js";
import { asId } from "../domain/ids.js";
import { MatchPhase, type MatchConfiguration } from "../domain/match.js";
import type { CombatantState } from "../domain/combatant.js";
import { canonicalSha256 } from "../core/hashes.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import { classifyAttackFacing } from "../combat/directional-armor.js";
import { generateDuelSeedSeries, STAGE9A_DUEL_PAIRS } from "./stage9a-combat-analysis.js";
import { runStandardBatch } from "../headless/batch-runner.js";
import { normalizeArenaDefinition } from "../arena/normalization.js";
import { hashArenaDefinition } from "../arena/arena-hash.js";

export const STAGE10B_SCHEMA = "stage10b-flanking-analysis-v1" as const;
// Current production control. Historical Stage 10 artifacts retain the earlier
// directional-only control hash in their committed reports.
export const STAGE10B_CONTROL_HASH = "c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf";
export const STAGE10B_SPEEDS = Object.freeze([{ id: "assault", value: 4 }, { id: "medium", value: 8 }, { id: "light", value: 10 }] as const);
export const STAGE10B_TURNS = Object.freeze([{ id: "assault", value: 4 }, { id: "medium", value: 8 }, { id: "light", value: 10 }] as const);
export const STAGE10B_TRANSITIONS = Object.freeze([
  { id: "front-side", sectors: ["FRONT", "LEFT"] },
  { id: "side-rear", sectors: ["LEFT", "REAR"] },
  { id: "front-rear", sectors: ["FRONT", "LEFT", "REAR"] },
] as const satisfies readonly { id: string; sectors: readonly ArmorFacing[] }[]);
export const MEANINGFUL_FLANK_TICKS = 30;
export const EXPERIMENT_ACTIVE_TICKS = 1800;
export const CONTROLLED_ARMOR = 560;
export const CONTROLLED_STRUCTURE = 240;

const blankFacing = (): Record<ArmorFacing, number> => ({ FRONT: 0, RIGHT: 0, REAR: 0, LEFT: 0 });
function requiredBuild(id: string) { const found = BUILD_DEFINITIONS.find((item) => item.id === id); if (!found) throw new Error(`Unknown build ${id}`); return found; }
function level(values: readonly { id: string; value: number }[], id: string) { const found = values.find((item) => item.id === id); if (!found) throw new Error(`Unknown level ${id}`); return found.value; }

export function relativeSector(defender: CombatantState, attacker: CombatantState): ArmorFacing {
  if (!defender.position || defender.facingRadians === undefined || !attacker.position) throw new Error("Placed combatants are required");
  return classifyAttackFacing(defender.position, defender.facingRadians, attacker.position, attacker.position);
}

export function defenderRelativePoint(defender: CombatantState, facing: ArmorFacing, radius: number) {
  if (!defender.position || defender.facingRadians === undefined) throw new Error("Placed defender is required");
  const offset = facing === "FRONT" ? 0 : facing === "LEFT" ? Math.PI / 2 : facing === "RIGHT" ? -Math.PI / 2 : Math.PI;
  return { x: defender.position.x + Math.cos(defender.facingRadians + offset) * radius, y: defender.position.y + Math.sin(defender.facingRadians + offset) * radius };
}

export function createStage10bConfiguration(seed: string, attackerSpeedId: string, defenderTurnId: string, orientation: "FORWARD"|"REVERSED"="FORWARD",terrain:"OPEN"|"RESTRICTED"="OPEN"): MatchConfiguration {
  const base = createStandardMatchConfiguration(seed);
  const attackerId=asId<"CombatantId">(orientation==="FORWARD"?"combatant-01":"combatant-02"),defenderId=asId<"CombatantId">(orientation==="FORWARD"?"combatant-02":"combatant-01");
  const attacker = instantiateBuild(attackerId, requiredBuild("light-skirmisher"));
  const defender = instantiateBuild(defenderId, requiredBuild("light-skirmisher"));
  const controlled = (source: typeof attacker, id: string, speed: number, turn: number) => ({
    ...structuredClone(source), buildDefinitionId: asId<"BuildDefinitionId">(id), chassis: {
      ...structuredClone(source.chassis), armor: CONTROLLED_ARMOR, structure: CONTROLLED_STRUCTURE,
      relativeSpeed: speed, relativeTurnRate: turn, collisionRadius: 1.8, heatCapacity: 100, equipmentCapacity: 6,
    },
  });
  const attackerConfig=controlled(attacker, `stage10b:attacker:${attackerSpeedId}`, level(STAGE10B_SPEEDS, attackerSpeedId), 10),defenderConfig=controlled(defender, `stage10b:defender:${defenderTurnId}`, 4, level(STAGE10B_TURNS, defenderTurnId));
  const combatants = orientation==="FORWARD"?[attackerConfig,defenderConfig]:[defenderConfig,attackerConfig];
  const points=[[-38,25],[0,25],[38,25],[38,0],[38,-25],[0,-25],[-38,-25],[-38,0]] as const;
  const arena=normalizeArenaDefinition({...base.arena,spawns:points.map(([x,y],index)=>({id:asId<"SpawnId">(`stage10b-${terrain.toLowerCase()}-${index+1}`),position:{x,y},facingRadians:Math.atan2(-y,-x),clearanceRadius:3}))});
  return { ...base, combatants,arena,arenaConfigurationHashSha256:hashArenaDefinition(arena), contentHashSha256: canonicalSha256({ diagnosticStage: STAGE10B_SCHEMA, productionContentHash: base.contentHashSha256, combatants,terrain,orientation }) };
}

export interface Stage10bFlankSpec { readonly seed: string; readonly attackerSpeedId: string; readonly defenderTurnId: string; readonly transitionId: string; readonly terrain: "OPEN" | "RESTRICTED"; readonly orientation: "FORWARD" | "REVERSED"; readonly defenderResponse: "STATIC"|"CLOSING"; }
export interface Stage10bFlankResult {
  readonly spec: Stage10bFlankSpec; readonly ticks: number; readonly rngDraws: number; readonly controlDecisions: number;
  readonly sectorTicks: Record<ArmorFacing, number>; readonly firingOpportunities: Record<ArmorFacing, number>;
  readonly attacks: Record<ArmorFacing, number>; readonly hits: Record<ArmorFacing, number>;
  readonly armorDamage: Record<ArmorFacing, number>; readonly structureDamage: Record<ArmorFacing, number>;
  readonly timeToFirstSide?: number; readonly timeToFirstRear?: number; readonly meaningfulFlank: boolean;
  readonly meaningfulFlankTicks: number; readonly attacksWhileMoving: number; readonly hitsWhileMoving: number;
  readonly attackerDistanceTraveled: number; readonly attackerAngularTravel: number; readonly defenderAngularRotation: number;
  readonly averageDistance: number; readonly objectiveChanges: number; readonly rearArmorDepleted: boolean; readonly rearLethal: boolean;
  readonly eventHash: string; readonly stateHash: string;
}

function angularDelta(a: number, b: number) { return Math.abs(normalizeAngleRadians(b - a)); }
function requests(attacker: CombatantState, defender: CombatantState) { return attacker.weaponGroups.map((group) => ({ attackerId: attacker.id, targetId: defender.id, weaponGroupId: group.id })); }

export function runStage10bFlank(spec: Stage10bFlankSpec): Stage10bFlankResult {
  const configuration = createStage10bConfiguration(spec.seed, spec.attackerSpeedId, spec.defenderTurnId,spec.orientation,spec.terrain);
  const match = initializeMatch(configuration, 2, 8, true);
  while (match.phase !== MatchPhase.ACTIVE) stepMatch(match, { fireControlMode: "NONE" });
  const a = match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:attacker"))!;
  const d = match.combatants.find(c=>c.configuration.buildDefinitionId.startsWith("stage10b:defender"))!;
  a.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  d.ai.nextDecisionTick = Number.MAX_SAFE_INTEGER;
  const transition = STAGE10B_TRANSITIONS.find((item) => item.id === spec.transitionId); if (!transition) throw new Error(`Unknown transition ${spec.transitionId}`);
  const sectorTicks = blankFacing(), opportunities = blankFacing(), attacks = blankFacing(), hits = blankFacing(), armorDamage = blankFacing(), structureDamage = blankFacing();
  let stage = 0, meaningful = 0, flankConsecutive = 0, maximumFlankConsecutive = 0, flankOpportunities = 0, objectiveChanges = 0, controlDecisions = 0;
  let firstSide: number | undefined, firstRear: number | undefined, attacksMoving = 0, hitsMoving = 0, distanceIntegral = 0;
  let attackerDistance = 0, attackerAngular = 0, defenderRotation = 0;
  let previousA = { ...a.position! }, previousDangle = d.facingRadians!, previousBearing = Math.atan2(a.position!.y-d.position!.y,a.position!.x-d.position!.x);
  let seenEvents = match.events.length;
  for (let activeTick = 0; activeTick < EXPERIMENT_ACTIVE_TICKS && a.lifecycle === "ACTIVE" && d.lifecycle === "ACTIVE"; activeTick++) {
    stage=Math.min(transition.sectors.length-1,Math.floor(activeTick/(EXPERIMENT_ACTIVE_TICKS/transition.sectors.length)));
    const desired = transition.sectors[stage]!;
    if (activeTick % 15 === 0) {
      const radius = spec.terrain === "OPEN" ? 18 : 12;
      const objective = defenderRelativePoint(d, desired, radius);
      if (setMovementObjective(match, a.id, objective)) objectiveChanges++;
      // The defender is not facing-aware; it merely attempts to close through the production movement system.
      if(spec.defenderResponse==="CLOSING")setMovementObjective(match,d.id,{...a.position!});
      controlDecisions++;
    }
    const sector = relativeSector(d, a); sectorTicks[sector]++;
    const range = distance(a.position!, d.position!); distanceIntegral += range;
    if ((sector === "LEFT" || sector === "RIGHT") && firstSide === undefined) firstSide = activeTick;
    if (sector === "REAR" && firstRear === undefined) firstRear = activeTick;
    const flank = sector === "LEFT" || sector === "RIGHT" || sector === "REAR";
    if (flank) { meaningful++; flankConsecutive++; maximumFlankConsecutive=Math.max(maximumFlankConsecutive,flankConsecutive); } else flankConsecutive = 0;
    const movingBefore = Math.hypot(a.velocity?.x ?? 0, a.velocity?.y ?? 0) > 0.05;
    const beforeAttacks = new Set(match.attacks.map((x) => x.id));
    stepMatch(match, { fireControlMode: "SCRIPTED", firingRequests: [...requests(a,d), ...requests(d,a)] });
    const newAttacks = match.attacks.filter((x) => !beforeAttacks.has(x.id) && x.attackerId === a.id);
    attacks[sector] += newAttacks.length; if (movingBefore) attacksMoving += newAttacks.length;
    if(newAttacks.length>0)opportunities[sector]++;
    if(flank&&newAttacks.length>0)flankOpportunities++;
    for (const event of match.events.slice(seenEvents)) {
      const p = event.payload as any;
      if (event.type === "ATTACK_HIT" && p.attackerId === a.id) { const f=p.facing as ArmorFacing; hits[f]++; if(movingBefore) hitsMoving++; }
      if (event.type === "ARMOR_DAMAGED" && p.attackerId === a.id) armorDamage[p.facing as ArmorFacing] += p.amountApplied;
      if (event.type === "STRUCTURE_DAMAGED" && p.attackerId === a.id) structureDamage[p.facing as ArmorFacing] += p.amountApplied;
    }
    seenEvents = match.events.length;
    attackerDistance += distance(previousA,a.position!); previousA={...a.position!};
    defenderRotation += angularDelta(previousDangle,d.facingRadians!); previousDangle=d.facingRadians!;
    const bearing=Math.atan2(a.position!.y-d.position!.y,a.position!.x-d.position!.x); attackerAngular+=angularDelta(previousBearing,bearing); previousBearing=bearing;
  }
  const eventHash=canonicalSha256(match.events), stateHash=canonicalSha256({tick:match.tick,phase:match.phase,combatants:match.combatants,attacks:match.attacks,projectiles:match.projectiles,rngState:match.rngState,rngDrawCount:match.rngDrawCount});
  return { spec,ticks:Object.values(sectorTicks).reduce((x,y)=>x+y,0),rngDraws:match.rngDrawCount,controlDecisions,sectorTicks,firingOpportunities:opportunities,attacks,hits,armorDamage,structureDamage,
    ...(firstSide===undefined?{}:{timeToFirstSide:firstSide}),...(firstRear===undefined?{}:{timeToFirstRear:firstRear}), meaningfulFlank:maximumFlankConsecutive>=MEANINGFUL_FLANK_TICKS&&flankOpportunities>0,meaningfulFlankTicks:meaningful,
    attacksWhileMoving:attacksMoving,hitsWhileMoving:hitsMoving,attackerDistanceTraveled:attackerDistance,attackerAngularTravel:attackerAngular,defenderAngularRotation:defenderRotation,
    averageDistance:distanceIntegral/Math.max(1,Object.values(sectorTicks).reduce((x,y)=>x+y,0)),objectiveChanges,rearArmorDepleted:d.armorSections.REAR===0,rearLethal:d.lifecycle==="DESTROYED"&&match.events.some(e=>e.type==="MECH_DESTROYED"&&(e.payload as any).combatantId===d.id&&(e.payload as any).lethalFacing==="REAR"),eventHash,stateHash };
}

export function analyzeNaturalFacing() {
  const batch=runStandardBatch({count:100,startSeed:"0000000000000000"});
  const byBuild=new Map<string,any>();
  for(const t of batch.matches.flatMap(m=>m.telemetry.combatants)){const row=byBuild.get(t.buildId)??{buildId:t.buildId,appearances:0,incomingHits:blankFacing(),outgoingHits:blankFacing(),armorDamage:blankFacing(),structureDamage:blankFacing(),lethal:blankFacing(),rearArmorDepletions:0};row.appearances++;for(const f of ARMOR_FACINGS){row.incomingHits[f]+=t.incomingHitsByFacing[f];row.outgoingHits[f]+=t.outgoingHitsByFacing[f];row.armorDamage[f]+=t.armorDamageByFacing[f];row.structureDamage[f]+=t.structureDamageByFacing[f];}row.rearArmorDepletions+=t.rearArmorDepletions;if(t.lethalFacing)row.lethal[t.lethalFacing]++;byBuild.set(t.buildId,row);}
  for(const row of byBuild.values()){const incoming=Object.values(row.incomingHits as Record<string,number>).reduce((a,b)=>a+b,0),outgoing=Object.values(row.outgoingHits as Record<string,number>).reduce((a,b)=>a+b,0);row.incomingPercent=Object.fromEntries(ARMOR_FACINGS.map(f=>[f,incoming?row.incomingHits[f]/incoming:0]));row.outgoingPercent=Object.fromEntries(ARMOR_FACINGS.map(f=>[f,outgoing?row.outgoingHits[f]/outgoing:0]));}
  return {batchHash:batch.deterministicHash,byBuild:[...byBuild.values()].sort((a,b)=>a.buildId.localeCompare(b.buildId))};
}

export function stage10bHash(value:unknown){return canonicalSha256(value);}
export function acceptedSeeds(start:string,count:number,pair:readonly string[]){return generateDuelSeedSeries(start,count,pair);}
export { STAGE9A_DUEL_PAIRS };
