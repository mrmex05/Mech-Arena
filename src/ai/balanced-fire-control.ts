import { BALANCED_AI_CONFIG } from "../content/balanced-ai.js";
import { HEAT_RULES } from "../content/combat-rules.js";
import type { FiringIntent, ScriptedFiringRequest } from "../domain/firing.js";
import { compareIds } from "../domain/ids.js";
import type { MatchState } from "../domain/match.js";
import { createFiringIntent, evaluateWeaponGroup } from "../combat/firing.js";
import { evaluateThermalFire } from "../combat/heat.js";

function threshold(match: MatchState, attackerId: string): number {
  const heat = match.combatants.find((item) => item.id === attackerId)!.heat;
  if (heat.state === "NORMAL") return 0.3;
  if (heat.state === "CRITICAL") return 1;
  const start = HEAT_RULES.thresholds.hotEnterFraction;
  const end = HEAT_RULES.thresholds.criticalEnterFraction;
  const t = Math.max(0, Math.min(1, (heat.current / heat.capacity - start) / (end - start)));
  return BALANCED_AI_CONFIG.hotMinimumFiringChance + t *
    (BALANCED_AI_CONFIG.hotMaximumFiringChance - BALANCED_AI_CONFIG.hotMinimumFiringChance);
}

export function gatherBalancedFiringIntents(match: MatchState): readonly FiringIntent[] {
  const requests: ScriptedFiringRequest[] = [];
  for (const attacker of [...match.combatants].sort((a, b) => compareIds(a.id, b.id))) {
    attacker.ai.fireControlDiagnostics = [];
    if (attacker.lifecycle !== "ACTIVE" || attacker.ai.currentTargetId === undefined) continue;
    for (const group of [...attacker.weaponGroups].sort((a, b) => compareIds(a.id, b.id))) {
      requests.push({ attackerId: attacker.id, targetId: attacker.ai.currentTargetId, weaponGroupId: group.id });
    }
  }
  const intents: FiringIntent[] = [];
  const reserved = new Map<string, number>();
  for (const request of requests) {
    const attacker = match.combatants.find((item) => item.id === request.attackerId)!;
    const evaluation = evaluateWeaponGroup(match, request);
    let reason: string = evaluation.reason;
    let withheld = reason === "THERMALLY_ILLEGAL";
    const chances = evaluation.members.filter((item) => item.eligible).map((item) => item.accuracy!.finalChance);
    const chance = chances.length === 0 ? undefined : Math.min(...chances);
    if (evaluation.accepted && chance! >= threshold(match, attacker.id)) {
      const intent = createFiringIntent(match, evaluation);
      const extra = reserved.get(attacker.id) ?? 0;
      const thermal = evaluateThermalFire({ state: attacker.heat.state, currentHeat: attacker.heat.current,
        capacity: attacker.heat.capacity, generatedHeat: [extra, ...intent.weapons.map((item) => item.heat)], thresholds: HEAT_RULES.thresholds });
      if (thermal.allowed) { reserved.set(attacker.id, thermal.projectedHeat - attacker.heat.current); intents.push(Object.freeze({ ...intent, projectedHeat: thermal.projectedHeat })); reason = "ELIGIBLE"; }
      else { reason = "THERMALLY_ILLEGAL"; withheld = true; }
    } else if (evaluation.accepted) { reason = "HOT_SELECTIVITY"; withheld = attacker.heat.state !== "NORMAL"; }
    attacker.ai.fireControlDiagnostics!.push({ tick: match.tick, weaponGroupId: request.weaponGroupId,
      decision: reason === "ELIGIBLE" ? "FIRE" : "HOLD", reason, ...(chance === undefined ? {} : { finalHitChance: chance }),
      ...(evaluation.thermal === undefined ? {} : { projectedHeat: evaluation.thermal.projectedHeat }), withheldDueToHeat: withheld });
  }
  return Object.freeze(intents);
}
