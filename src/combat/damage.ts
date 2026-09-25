import type { AttackState } from "../domain/attack.js";
import type { CombatantState } from "../domain/combatant.js";
import type { DamageApplication, DamageContributionState } from "../domain/damage.js";
import type {
  ArmorDamagedPayload,
  MechDestroyedPayload,
  StructureDamagedPayload,
} from "../domain/event.js";
import { compareIds } from "../domain/ids.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import { finishMatch } from "../core/state-machine.js";
import type { ArmorFacing } from "../domain/armor.js";
import { classifyAttackFacing } from "./directional-armor.js";

function assertDurabilityValue(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be finite and non-negative`);
  }
}

export function calculateDamageApplication(
  armor: number,
  structure: number,
  incomingDamage: number,
): DamageApplication {
  assertDurabilityValue(armor, "Armor");
  assertDurabilityValue(structure, "Structure");
  assertDurabilityValue(incomingDamage, "Incoming damage");
  const armorDamage = Math.min(armor, incomingDamage);
  const armorOverflow = incomingDamage - armorDamage;
  const structureDamage = Math.min(structure, armorOverflow);
  const actualDamage = armorDamage + structureDamage;
  return Object.freeze({
    armorBefore: armor,
    armorAfter: armor - armorDamage,
    structureBefore: structure,
    structureAfter: structure - structureDamage,
    incomingDamage,
    armorDamage,
    structureDamage,
    actualDamage,
    armorOverflow,
    overkill: incomingDamage - actualDamage,
    destroyed: structure > 0 && structure - structureDamage <= 0,
  });
}

function contributionFor(
  match: MatchState,
  attack: AttackState,
): DamageContributionState {
  let contribution = match.damageContributions.find(
    (item) => item.attackerId === attack.attackerId && item.targetId === attack.targetId,
  );
  if (contribution === undefined) {
    contribution = {
      attackerId: attack.attackerId,
      targetId: attack.targetId,
      actualDamage: 0,
      armorDamage: 0,
      structureDamage: 0,
    };
    match.damageContributions.push(contribution);
    match.damageContributions.sort(
      (left, right) => compareIds(left.attackerId, right.attackerId) || compareIds(left.targetId, right.targetId),
    );
  }
  return contribution;
}

function eliminate(match: MatchState, target: CombatantState, attack: AttackState, lethalFacing: ArmorFacing): void {
  if (target.lifecycle === "DESTROYED") return;
  const destroyedBefore = match.combatants.filter((item) => item.lifecycle === "DESTROYED").length;
  const placement = match.combatants.length - destroyedBefore;
  const groupId = `simultaneous-elimination:${String(match.tick).padStart(8, "0")}`;
  const destructionEventSequence = match.eventSequence;
  target.lifecycle = "DESTROYED";
  target.destructionTick = match.tick;
  target.destructionEventSequence = destructionEventSequence;
  target.destroyedById = attack.attackerId;
  target.simultaneousEliminationGroupId = groupId;
  target.placement = placement;
  target.velocity = { x: 0, y: 0 };
  delete target.navigation;

  const attacker = match.combatants.find((item) => item.id === attack.attackerId);
  if (attacker === undefined) throw new Error(`Missing damage attacker ${attack.attackerId}`);
  attacker.kos += 1;

  const targetTelemetry = match.telemetry.combatants.find((item) => item.combatantId === target.id);
  if (targetTelemetry !== undefined) {
    targetTelemetry.destructionTick = match.tick;
    targetTelemetry.simultaneousEliminationGroupId = groupId;
    targetTelemetry.placement = placement;
  }
  const attackerTelemetry = match.telemetry.combatants.find((item) => item.combatantId === attacker.id);
  if (attackerTelemetry !== undefined) attackerTelemetry.kos = attacker.kos;

  emitEvent<MechDestroyedPayload>(match, "MECH_DESTROYED", {
    combatantId: target.id,
    creditedAttackerId: attack.attackerId,
    attackId: attack.id,
    destructionTick: match.tick,
    destructionEventSequence,
    simultaneousEliminationGroupId: groupId,
    placement,
    lethalFacing,
  });
}

export function applyResolvedHitDamage(match: MatchState, attack: AttackState): DamageApplication | undefined {
  if (attack.result !== "HIT") return undefined;
  const target = match.combatants.find((item) => item.id === attack.targetId);
  if (target === undefined) throw new Error(`Missing damage target ${attack.targetId}`);
  if (target.lifecycle === "DESTROYED") return undefined;

  if (target.position === undefined || target.facingRadians === undefined) throw new Error(`Damage target ${target.id} lacks spatial state`);
  const facing = classifyAttackFacing(target.position, target.facingRadians, attack.origin, attack.targetPositionAtLaunch);
  const result = calculateDamageApplication(target.armorSections[facing], target.structure, attack.potentialDamage);
  target.armorSections[facing] = result.armorAfter;
  target.structure = result.structureAfter;

  if (result.actualDamage > 0) {
    const contribution = contributionFor(match, attack);
    contribution.actualDamage += result.actualDamage;
    contribution.armorDamage += result.armorDamage;
    contribution.structureDamage += result.structureDamage;
  }

  if (result.armorDamage > 0) {
    emitEvent<ArmorDamagedPayload>(match, "ARMOR_DAMAGED", {
      attackId: attack.id,
      attackerId: attack.attackerId,
      targetId: attack.targetId,
      weaponInstanceId: attack.weaponInstanceId,
      amountApplied: result.armorDamage,
      facing,
      armorBefore: result.armorBefore,
      armorAfter: result.armorAfter,
      overflowToStructure: result.armorOverflow,
    });
  }
  if (result.structureDamage > 0) {
    emitEvent<StructureDamagedPayload>(match, "STRUCTURE_DAMAGED", {
      attackId: attack.id,
      attackerId: attack.attackerId,
      targetId: attack.targetId,
      weaponInstanceId: attack.weaponInstanceId,
      amountApplied: result.structureDamage,
      facing,
      structureBefore: result.structureBefore,
      structureAfter: result.structureAfter,
      overkill: result.overkill,
    });
  }
  if (result.destroyed) eliminate(match, target, attack, facing);
  return result;
}

export function finalizeCombatOutcome(match: MatchState): void {
  if (match.phase !== MatchPhase.ACTIVE && match.phase !== MatchPhase.ESCALATION) return;
  if (!match.combatants.some((combatant) => combatant.destructionTick !== undefined)) return;
  const operational = match.combatants.filter((combatant) => combatant.lifecycle === "ACTIVE");
  if (operational.length > 1) return;
  if (operational.length === 1) {
    const winner = operational[0]!;
    winner.placement = 1;
    const telemetry = match.telemetry.combatants.find((item) => item.combatantId === winner.id);
    if (telemetry !== undefined) telemetry.placement = 1;
    finishMatch(match, { reason: "COMBAT_VICTORY", winnerId: winner.id });
    return;
  }
  finishMatch(match, { reason: "ZERO_SURVIVOR" });
}
