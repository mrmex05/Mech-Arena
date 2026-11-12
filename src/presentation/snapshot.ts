import type { ArmorFacing } from "../domain/armor.js";
import type { GameEvent } from "../domain/event.js";
import type { MatchState } from "../domain/match.js";
import type { Vector2 } from "../domain/vector.js";
import { ARMOR_SECTOR_ARCS, distributeArmor } from "../combat/directional-armor.js";
import { DIRECTIONAL_ARMOR_RULES } from "../content/combat-rules.js";

export interface RenderCombatantSnapshot {
  readonly id: string; readonly label: string; readonly displayName: string; readonly buildId: string; readonly chassisClass: string;
  readonly position: Vector2; readonly velocity: Vector2; readonly facingRadians: number;
  readonly collisionRadius: number; readonly lifecycle: string;
  readonly targetId?: string; readonly tacticalMode: string;
  readonly heat: { readonly current: number; readonly capacity: number; readonly state: string };
  readonly armor: Readonly<Record<ArmorFacing, number>>;
  readonly armorMaximum: Readonly<Record<ArmorFacing, number>>;
  readonly structure: number; readonly structureMaximum: number;
  readonly movementObjective?: Vector2; readonly path: readonly Vector2[]; readonly waypointIndex: number;
  readonly facingIntentRadians?: number;
  readonly currentSpeed: number;
  readonly navigationStatus?: string;
  readonly navigationDiagnostics: { readonly blockedTicks: number; readonly replans: number; readonly pathFailures: number; readonly recoveryAttempts: number };
  readonly movementAuthority: { readonly translationOpportunity: number; readonly translationUsed: number; readonly translationForfeitedByFacing: number; readonly rotationOpportunity: number; readonly rotationUsed: number };
  readonly statistics: { readonly damageDealt: number; readonly damageTaken: number; readonly hits: number; readonly shots: number; readonly kos: number; readonly placement?: number };
}

export interface RenderElimination { readonly sequence:number; readonly tick:number; readonly eliminatedId:string; readonly creditedAttackerId?:string; }

export interface RenderEvent {
  readonly sequence: number; readonly tick: number; readonly type: "FIRE"|"PROJECTILE"|"HIT"|"MISS"|"ARMOR_DAMAGE"|"STRUCTURE_DAMAGE"|"DESTROYED";
  readonly sourceId?: string; readonly targetId?: string; readonly position?: Vector2; readonly origin?: Vector2; readonly amount?: number; readonly facing?: ArmorFacing;
}

export interface RenderSnapshot {
  readonly schemaVersion: "render-snapshot-v1"; readonly matchId: string; readonly seed: string;
  readonly tick: number; readonly simulationSeconds: number; readonly tickRate: number; readonly phase: string;
  readonly arena: { readonly width: number; readonly height: number; readonly obstacles: MatchState["configuration"]["arena"]["obstacles"]; readonly spawns: MatchState["configuration"]["arena"]["spawns"]; readonly armorSectors: typeof ARMOR_SECTOR_ARCS };
  readonly combatants: readonly RenderCombatantSnapshot[]; readonly operationalCount: number;
  readonly eliminations: readonly RenderElimination[];
  readonly finish?: { readonly reason: string; readonly winnerId?: string };
}

function point(value: Readonly<Vector2> | undefined): Vector2 | undefined { return value === undefined ? undefined : Object.freeze({ x: value.x, y: value.y }); }

export function toRenderSnapshot(match: Readonly<MatchState>,displayNames?:readonly string[]): RenderSnapshot {
  const placeholderNames=["Atlas","Blaze","Comet","Drift","Echo","Frost","Grit","Havoc"];
  const combatants = match.combatants.map((combatant, index) => {
    const max = distributeArmor(combatant.configuration.chassis.armor, DIRECTIONAL_ARMOR_RULES.distribution);
    const telemetry=match.telemetry.combatants.find(item=>item.combatantId===combatant.id)!;
    return Object.freeze({
      id: combatant.id, label: String(index + 1), displayName:displayNames?.[index]??placeholderNames[index]!, buildId: combatant.configuration.buildDefinitionId, chassisClass:combatant.configuration.chassis.chassisClass,
      position: point(combatant.position) ?? Object.freeze({ x: 0, y: 0 }), velocity: point(combatant.velocity) ?? Object.freeze({ x: 0, y: 0 }),
      facingRadians: combatant.facingRadians ?? 0, collisionRadius: combatant.configuration.chassis.collisionRadius, lifecycle: combatant.lifecycle,
      ...(combatant.ai.currentTargetId === undefined ? {} : { targetId: combatant.ai.currentTargetId }), tacticalMode: combatant.ai.tactical.mode,
      heat: Object.freeze({ current: combatant.heat.current, capacity: combatant.heat.capacity, state: combatant.heat.state }),
      armor: Object.freeze({ ...combatant.armorSections }), armorMaximum: Object.freeze(max), structure: combatant.structure, structureMaximum: combatant.configuration.chassis.structure,
      ...(point(combatant.ai.movementObjective) === undefined ? {} : { movementObjective: point(combatant.ai.movementObjective)! }),
      path: Object.freeze((combatant.navigation?.path ?? []).map((item) => point(item)!)), waypointIndex: combatant.navigation?.waypointIndex ?? 0,
      ...(combatant.ai.facingIntentRadians === undefined ? {} : { facingIntentRadians: combatant.ai.facingIntentRadians }),
      currentSpeed: Math.hypot(combatant.velocity?.x ?? 0, combatant.velocity?.y ?? 0),
      ...(combatant.navigation?.status === undefined ? {} : { navigationStatus: combatant.navigation.status }),
      navigationDiagnostics: Object.freeze({ blockedTicks: combatant.navigation?.diagnostics.blockedTicks ?? 0, replans: combatant.navigation?.diagnostics.replans ?? 0, pathFailures: combatant.navigation?.diagnostics.pathFailures ?? 0, recoveryAttempts: combatant.navigation?.diagnostics.recoveryAttempts ?? 0 }),
      movementAuthority: Object.freeze({ translationOpportunity: combatant.ai.movementAuthority.translationOpportunity, translationUsed: combatant.ai.movementAuthority.translationUsed, translationForfeitedByFacing: combatant.ai.movementAuthority.translationForfeitedByFacing, rotationOpportunity: combatant.ai.movementAuthority.rotationOpportunity, rotationUsed: combatant.ai.movementAuthority.rotationUsed }),
      statistics:Object.freeze({damageDealt:telemetry.damageDealt,damageTaken:telemetry.damageTaken,hits:telemetry.hits,shots:telemetry.shots,kos:telemetry.kos,...(telemetry.placement===undefined?{}:{placement:telemetry.placement})}),
    });
  });
  const eliminations=match.events.filter(event=>event.type==="MECH_DESTROYED").map(event=>{const payload=event.payload as Record<string,unknown>;return Object.freeze({sequence:event.sequence,tick:event.tick,eliminatedId:String(payload.combatantId),...(payload.creditedAttackerId===undefined?{}:{creditedAttackerId:String(payload.creditedAttackerId)})});});
  const finished = match.telemetry.finishReason === undefined ? undefined : Object.freeze({ reason: match.telemetry.finishReason, ...(match.telemetry.winnerId === undefined ? {} : { winnerId: match.telemetry.winnerId }) });
  return Object.freeze({ schemaVersion: "render-snapshot-v1", matchId: match.id, seed: match.configuration.seedHex64, tick: match.tick, simulationSeconds: match.tick / match.configuration.rules.tickRate, tickRate: match.configuration.rules.tickRate, phase: match.phase, arena: Object.freeze({ width: match.configuration.arena.width, height: match.configuration.arena.height, obstacles: Object.freeze(match.configuration.arena.obstacles.map((item) => Object.freeze({ ...item }))), spawns: Object.freeze(match.configuration.arena.spawns.map((item) => Object.freeze({ ...item, position: Object.freeze({ ...item.position }) }))), armorSectors: ARMOR_SECTOR_ARCS }), combatants: Object.freeze(combatants), operationalCount: combatants.filter((item) => item.lifecycle === "ACTIVE").length, eliminations:Object.freeze(eliminations), ...(finished === undefined ? {} : { finish: finished }) });
}

export function toRenderEvents(events: readonly GameEvent<unknown>[], afterSequence = 0): readonly RenderEvent[] {
  const output: RenderEvent[] = [];
  for (const event of events) {
    if (event.sequence <= afterSequence) continue;
    const p = event.payload as Record<string, unknown>;
    const common = { sequence: event.sequence, tick: event.tick };
    if (event.type === "WEAPON_GROUP_FIRED") output.push({ ...common, type: "FIRE", sourceId: String(p.attackerId), targetId: String(p.targetId) });
    else if (event.type === "PROJECTILE_LAUNCHED") output.push({ ...common, type: "PROJECTILE", sourceId: String(p.attackerId), targetId: String(p.targetId), origin: point(p.origin as Vector2)!, position: point(p.targetPositionAtLaunch as Vector2)! });
    else if (event.type === "ATTACK_HIT" || event.type === "ATTACK_MISSED") output.push({ ...common, type: event.type === "ATTACK_HIT" ? "HIT" : "MISS", sourceId: String(p.attackerId), targetId: String(p.targetId), ...(p.facing === undefined ? {} : { facing: p.facing as ArmorFacing }) });
    else if (event.type === "ARMOR_DAMAGED" || event.type === "STRUCTURE_DAMAGED") output.push({ ...common, type: event.type === "ARMOR_DAMAGED" ? "ARMOR_DAMAGE" : "STRUCTURE_DAMAGE", sourceId: String(p.attackerId), targetId: String(p.targetId), amount: Number(p.amountApplied), facing: p.facing as ArmorFacing });
    else if (event.type === "MECH_DESTROYED") output.push({ ...common, type: "DESTROYED", sourceId: String(p.creditedAttackerId), targetId: String(p.combatantId) });
  }
  return Object.freeze(output.map((item) => Object.freeze(item)));
}
