import { distance } from "../arena/geometry.js";
import { hasDirectLineOfSight } from "../arena/line-of-sight.js";
import { ACCURACY_RULES, HEAT_RULES } from "../content/combat-rules.js";
import type { CombatantState } from "../domain/combatant.js";
import type {
  FiringIntent,
  FiringIntentWeapon,
  ScriptedFiringRequest,
  WeaponGroupEvaluation,
  WeaponMemberEvaluation,
} from "../domain/firing.js";
import { compareIds } from "../domain/ids.js";
import type { MatchState } from "../domain/match.js";
import type { WeaponDefinition, WeaponInstance } from "../domain/weapon.js";
import { secondsToTicks } from "../core/time.js";
import { calculateAccuracy, meetsMinimumFiringChance } from "./accuracy.js";
import { evaluateThermalFire } from "./heat.js";

function deepFreeze<T>(value: T, visited = new Set<object>()): T {
  if (value === null || typeof value !== "object" || visited.has(value)) return value;
  visited.add(value);
  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child, visited);
  return Object.freeze(value);
}

function speedOf(combatant: CombatantState): number {
  return combatant.velocity === undefined
    ? 0
    : Math.hypot(combatant.velocity.x, combatant.velocity.y);
}

function weaponDefinition(combatant: CombatantState, instanceId: string): WeaponDefinition {
  const configured = combatant.configuration.equipment.find((item) => item.instanceId === instanceId);
  if (configured === undefined || configured.definition.kind !== "weapon") {
    throw new Error(`Missing weapon definition for ${instanceId}`);
  }
  return configured.definition as WeaponDefinition;
}

function weaponInstance(combatant: CombatantState, instanceId: string): WeaponInstance {
  const instance = combatant.equipment.find((item) => item.id === instanceId);
  if (instance === undefined || !("readyTick" in instance)) {
    throw new Error(`Missing weapon instance ${instanceId}`);
  }
  return instance;
}

export function isWeaponReady(instance: WeaponInstance, currentTick: number): boolean {
  if (!Number.isInteger(currentTick) || currentTick < 0) throw new Error("Current tick must be a non-negative integer");
  return instance.operational && currentTick >= instance.readyTick;
}

function rejected(
  request: ScriptedFiringRequest,
  reason: WeaponGroupEvaluation["reason"],
  members: readonly WeaponMemberEvaluation[] = [],
): WeaponGroupEvaluation {
  return Object.freeze({
    accepted: false,
    reason,
    attackerId: request.attackerId,
    targetId: request.targetId,
    weaponGroupId: request.weaponGroupId,
    members: Object.freeze(structuredClone(members)),
  });
}

export function evaluateWeaponGroup(
  match: MatchState,
  request: ScriptedFiringRequest,
): WeaponGroupEvaluation {
  const attacker = match.combatants.find((item) => item.id === request.attackerId);
  if (attacker === undefined) return rejected(request, "INVALID_ATTACKER");
  const target = match.combatants.find((item) => item.id === request.targetId);
  if (target === undefined || target.id === attacker.id) return rejected(request, "INVALID_TARGET");
  if (attacker.lifecycle !== "ACTIVE") return rejected(request, "ATTACKER_NOT_ACTIVE");
  if (target.lifecycle !== "ACTIVE") return rejected(request, "TARGET_NOT_ACTIVE");
  if (attacker.position === undefined || target.position === undefined) return rejected(request, "MISSING_POSITION");
  const group = attacker.weaponGroups.find((item) => item.id === request.weaponGroupId);
  if (group === undefined) return rejected(request, "INVALID_GROUP");
  if (!hasDirectLineOfSight(match.configuration.arena, attacker.position, target.position)) {
    return rejected(request, "BLOCKED_LOS");
  }

  const range = distance(attacker.position, target.position);
  const shooterSpeed = speedOf(attacker);
  const targetSpeed = speedOf(target);
  const members: WeaponMemberEvaluation[] = [];
  for (const instanceId of [...group.memberInstanceIds].sort(compareIds)) {
    const instance = weaponInstance(attacker, instanceId);
    const definition = weaponDefinition(attacker, instanceId);
    if (!instance.operational) {
      members.push({ weaponInstanceId: instance.id, eligible: false, reason: "NON_OPERATIONAL", readyTick: instance.readyTick });
      continue;
    }
    if (!isWeaponReady(instance, match.tick)) {
      members.push({ weaponInstanceId: instance.id, eligible: false, reason: "ON_COOLDOWN", readyTick: instance.readyTick });
      continue;
    }
    if (definition.rangeProfile.hardMaximum !== undefined && range > definition.rangeProfile.hardMaximum) {
      members.push({ weaponInstanceId: instance.id, eligible: false, reason: "BEYOND_HARD_RANGE", readyTick: instance.readyTick });
      continue;
    }
    const accuracy = calculateAccuracy({
      weaponBaseAccuracy: definition.baseAccuracy,
      rangeProfile: definition.rangeProfile,
      distance: range,
      targetSpeed,
      shooterSpeed,
      rules: ACCURACY_RULES,
    });
    if (!meetsMinimumFiringChance(accuracy.finalChance, ACCURACY_RULES.minimumFiringChance)) {
      members.push({ weaponInstanceId: instance.id, eligible: false, reason: "BELOW_MINIMUM_HIT_CHANCE", readyTick: instance.readyTick, accuracy });
      continue;
    }
    members.push({ weaponInstanceId: instance.id, eligible: true, reason: "ELIGIBLE", readyTick: instance.readyTick, accuracy });
  }

  const eligible = members.filter((member) => member.eligible);
  if (eligible.length === 0) return Object.freeze({ ...rejected(request, "NO_ELIGIBLE_WEAPONS", members), distance: range });
  const generatedHeat = eligible.map((member) => weaponDefinition(attacker, member.weaponInstanceId).heat);
  const thermal = evaluateThermalFire({
    state: attacker.heat.state,
    currentHeat: attacker.heat.current,
    capacity: attacker.heat.capacity,
    generatedHeat,
    thresholds: HEAT_RULES.thresholds,
  });
  if (!thermal.allowed) {
    return Object.freeze({ ...rejected(request, "THERMALLY_ILLEGAL", members), distance: range, thermal });
  }
  return Object.freeze({
    accepted: true,
    reason: "ELIGIBLE",
    attackerId: attacker.id,
    targetId: target.id,
    weaponGroupId: group.id,
    distance: range,
    members: Object.freeze(structuredClone(members)),
    thermal,
  });
}

export function createFiringIntent(match: MatchState, evaluation: WeaponGroupEvaluation): FiringIntent {
  if (!evaluation.accepted || evaluation.distance === undefined || evaluation.thermal === undefined) {
    throw new Error("Cannot create an intent from a rejected evaluation");
  }
  const attacker = match.combatants.find((item) => item.id === evaluation.attackerId)!;
  const target = match.combatants.find((item) => item.id === evaluation.targetId)!;
  const weapons: FiringIntentWeapon[] = evaluation.members
    .filter((member) => member.eligible)
    .sort((left, right) => compareIds(left.weaponInstanceId, right.weaponInstanceId))
    .map((member) => {
      const definition = weaponDefinition(attacker, member.weaponInstanceId);
      return {
        weaponInstanceId: member.weaponInstanceId,
        definitionId: definition.id,
        cooldownTicks: secondsToTicks(definition.cooldownSeconds, match.configuration.rules.tickRate),
        heat: definition.heat,
        damage: definition.damage,
        attackMode: definition.attackMode,
        ...(definition.projectileSpeed === undefined ? {} : { projectileSpeed: definition.projectileSpeed }),
        missileCount: definition.missileCount ?? 1,
        accuracy: structuredClone(member.accuracy!),
      };
    });
  return deepFreeze(structuredClone({
    attackerId: attacker.id,
    targetId: target.id,
    weaponGroupId: evaluation.weaponGroupId,
    launchTick: match.tick,
    origin: { ...attacker.position! },
    targetPositionAtLaunch: { ...target.position! },
    rangeAtLaunch: evaluation.distance,
    shooterSpeedAtLaunch: speedOf(attacker),
    targetSpeedAtLaunch: speedOf(target),
    weapons,
    projectedHeat: evaluation.thermal.projectedHeat,
  }));
}

export function gatherFiringIntents(
  match: MatchState,
  requests: readonly ScriptedFiringRequest[],
): readonly FiringIntent[] {
  const ordered = [...requests].sort((left, right) =>
    compareIds(left.attackerId, right.attackerId) ||
    compareIds(left.weaponGroupId, right.weaponGroupId) ||
    compareIds(left.targetId, right.targetId));
  const keys = new Set<string>();
  const intents: FiringIntent[] = [];
  const reservedHeat = new Map<string, number>();
  for (const request of ordered) {
    const key = `${request.attackerId}\u0000${request.weaponGroupId}`;
    if (keys.has(key)) throw new Error("A weapon group may receive only one firing request per tick");
    keys.add(key);
    const evaluation = evaluateWeaponGroup(match, request);
    if (evaluation.accepted) {
      const intent = createFiringIntent(match, evaluation);
      const attacker = match.combatants.find((item) => item.id === request.attackerId)!;
      const previouslyReserved = reservedHeat.get(attacker.id) ?? 0;
      const combinedThermal = evaluateThermalFire({
        state: attacker.heat.state,
        currentHeat: attacker.heat.current,
        capacity: attacker.heat.capacity,
        generatedHeat: [previouslyReserved, ...intent.weapons.map((weapon) => weapon.heat)],
        thresholds: HEAT_RULES.thresholds,
      });
      if (combinedThermal.allowed) {
        reservedHeat.set(attacker.id, combinedThermal.projectedHeat - attacker.heat.current);
        intents.push(deepFreeze(structuredClone({ ...intent, projectedHeat: combinedThermal.projectedHeat })));
      }
    }
  }
  return Object.freeze(intents);
}
