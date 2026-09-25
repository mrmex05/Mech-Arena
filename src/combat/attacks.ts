import type { AttackState, ProjectileState } from "../domain/attack.js";
import type {
  AttackResolvedPayload,
  HeatStateChangedPayload,
  ProjectileLaunchedPayload,
  WeaponGroupFiredPayload,
} from "../domain/event.js";
import type { FiringIntent } from "../domain/firing.js";
import { asId, compareIds } from "../domain/ids.js";
import type { MatchState } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import { DeterministicRng } from "../core/prng.js";
import { HEAT_RULES } from "../content/combat-rules.js";
import { determineHeatState } from "./heat.js";
import { applyResolvedHitDamage } from "./damage.js";
import { classifyAttackFacing } from "./directional-armor.js";

function attackId(tick: number, weaponId: string, ordinal: number): string {
  return `attack:${String(tick).padStart(8, "0")}:${weaponId}:${String(ordinal).padStart(2, "0")}`;
}

function resolutionTick(intent: FiringIntent, speed: number | undefined, tickRate: number): number {
  if (speed === undefined) return intent.launchTick;
  return intent.launchTick + Math.max(1, Math.ceil((intent.rangeAtLaunch / speed) * tickRate));
}

export function commitFiringIntents(match: MatchState, input: readonly FiringIntent[]): void {
  const intents = [...input].sort((left, right) =>
    compareIds(left.attackerId, right.attackerId) || compareIds(left.weaponGroupId, right.weaponGroupId));
  const rng = new DeterministicRng({
    algorithm: match.configuration.versions.rngAlgorithmVersion as "xoshiro128ss-v1",
    state: match.rngState,
    drawCount: match.rngDrawCount,
  });
  for (const intent of intents) {
    const attacker = match.combatants.find((item) => item.id === intent.attackerId);
    if (attacker === undefined) throw new Error(`Missing intent attacker ${intent.attackerId}`);
    const heatBefore = attacker.heat.current;
    const heatStateBefore = attacker.heat.state;
    const heatGenerated = intent.weapons.reduce((total, weapon) => total + weapon.heat, 0);
    const attackCount = intent.weapons.reduce((total, weapon) => total + weapon.missileCount, 0);
    emitEvent<WeaponGroupFiredPayload>(match, "WEAPON_GROUP_FIRED", {
      attackerId: intent.attackerId,
      targetId: intent.targetId,
      weaponGroupId: intent.weaponGroupId,
      weaponInstanceIds: intent.weapons.map((weapon) => weapon.weaponInstanceId),
      heatGenerated,
      attackCount,
    });
    for (const weapon of [...intent.weapons].sort((left, right) => compareIds(left.weaponInstanceId, right.weaponInstanceId))) {
      const instance = attacker.equipment.find((item) => item.id === weapon.weaponInstanceId);
      if (instance === undefined || !("readyTick" in instance)) throw new Error(`Missing weapon ${weapon.weaponInstanceId}`);
      instance.readyTick = intent.launchTick + weapon.cooldownTicks;
      const dueTick = resolutionTick(intent, weapon.projectileSpeed, match.configuration.rules.tickRate);
      for (let ordinal = 1; ordinal <= weapon.missileCount; ordinal += 1) {
        const id = asId<"AttackId">(attackId(intent.launchTick, weapon.weaponInstanceId, ordinal));
        const roll = rng.nextFloat01(`attack-hit:${id}`);
        const attack: AttackState = {
          id,
          attackerId: intent.attackerId,
          targetId: intent.targetId,
          weaponInstanceId: weapon.weaponInstanceId,
          weaponGroupId: intent.weaponGroupId,
          launchTick: intent.launchTick,
          resolutionTick: dueTick,
          attackMode: weapon.attackMode,
          origin: { ...intent.origin },
          targetPositionAtLaunch: { ...intent.targetPositionAtLaunch },
          rangeAtLaunch: intent.rangeAtLaunch,
          shooterSpeedAtLaunch: intent.shooterSpeedAtLaunch,
          targetSpeedAtLaunch: intent.targetSpeedAtLaunch,
          rangeEffectiveness: weapon.accuracy.rangeEffectiveness,
          finalHitChance: weapon.accuracy.finalChance,
          hitRoll: roll,
          result: roll < weapon.accuracy.finalChance ? "HIT" : "MISS",
          ...(weapon.missileCount === 1 ? {} : { missileOrdinal: ordinal, missileCount: weapon.missileCount }),
          potentialDamage: weapon.damage / weapon.missileCount,
          status: "IN_FLIGHT",
        };
        match.attacks.push(attack);
        if (weapon.attackMode === "PROJECTILE") {
          const projectile: ProjectileState = {
            id: asId<"ProjectileId">(`projectile:${id}`),
            attackId: id,
            launchTick: intent.launchTick,
            resolutionTick: dueTick,
            origin: { ...intent.origin },
            targetPositionAtLaunch: { ...intent.targetPositionAtLaunch },
            position: { ...intent.origin },
            status: "IN_FLIGHT",
          };
          match.projectiles.push(projectile);
          emitEvent<ProjectileLaunchedPayload>(match, "PROJECTILE_LAUNCHED", {
            projectileId: projectile.id,
            attackId: id,
            attackerId: intent.attackerId,
            targetId: intent.targetId,
            weaponInstanceId: weapon.weaponInstanceId,
            launchTick: intent.launchTick,
            resolutionTick: dueTick,
            origin: { ...intent.origin },
            targetPositionAtLaunch: { ...intent.targetPositionAtLaunch },
          });
        }
      }
    }
    attacker.heat.current = heatBefore + heatGenerated;
    attacker.heat.state = determineHeatState(attacker.heat.current, attacker.heat.capacity, heatStateBefore, HEAT_RULES.thresholds);
    if (attacker.heat.state !== heatStateBefore) {
      emitEvent<HeatStateChangedPayload>(match, "HEAT_STATE_CHANGED", {
        combatantId: attacker.id,
        from: heatStateBefore,
        to: attacker.heat.state,
        currentHeat: attacker.heat.current,
        heatCapacity: attacker.heat.capacity,
      });
    }
  }
  const snapshot = rng.snapshot();
  match.rngState = snapshot.state;
  match.rngDrawCount = snapshot.drawCount;
}

export function advanceAndResolveAttacks(match: MatchState): void {
  for (const projectile of match.projectiles.filter((item) => item.status === "IN_FLIGHT")) {
    const duration = projectile.resolutionTick - projectile.launchTick;
    const fraction = duration <= 0 ? 1 : Math.min(1, Math.max(0, (match.tick - projectile.launchTick) / duration));
    projectile.position = {
      x: projectile.origin.x + (projectile.targetPositionAtLaunch.x - projectile.origin.x) * fraction,
      y: projectile.origin.y + (projectile.targetPositionAtLaunch.y - projectile.origin.y) * fraction,
    };
    if (match.tick >= projectile.resolutionTick) projectile.status = "RESOLVED";
  }
  const due = match.attacks
    .filter((attack) => attack.status === "IN_FLIGHT" && attack.resolutionTick <= match.tick)
    .sort((left, right) => left.resolutionTick - right.resolutionTick || compareIds(left.id, right.id) || (left.missileOrdinal ?? 0) - (right.missileOrdinal ?? 0));
  for (const attack of due) {
    attack.status = "RESOLVED";
    const target = match.combatants.find((item) => item.id === attack.targetId);
    const facing = target?.position === undefined || target.facingRadians === undefined
      ? undefined
      : classifyAttackFacing(target.position, target.facingRadians, attack.origin, attack.targetPositionAtLaunch);
    const payload: AttackResolvedPayload = {
      attackId: attack.id,
      attackerId: attack.attackerId,
      targetId: attack.targetId,
      weaponInstanceId: attack.weaponInstanceId,
      weaponGroupId: attack.weaponGroupId,
      ...(attack.missileOrdinal === undefined ? {} : { missileOrdinal: attack.missileOrdinal, missileCount: attack.missileCount }),
      potentialDamage: attack.potentialDamage,
      hitRoll: attack.hitRoll,
      finalHitChance: attack.finalHitChance,
      ...(facing === undefined ? {} : { facing }),
    };
    emitEvent(match, attack.result === "HIT" ? "ATTACK_HIT" : "ATTACK_MISSED", payload);
    if (attack.result === "HIT") applyResolvedHitDamage(match, attack);
  }
}
