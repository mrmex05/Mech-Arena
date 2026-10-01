import type { RenderCombatantSnapshot, RenderSnapshot } from "./snapshot.js";

export function interpolateAngle(from: number, to: number, alpha: number): number {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * Math.max(0, Math.min(1, alpha));
}

export function interpolateSnapshots(previous: RenderSnapshot, current: RenderSnapshot, alpha: number): RenderSnapshot {
  const t = Math.max(0, Math.min(1, alpha)), byId = new Map(previous.combatants.map((item) => [item.id, item]));
  const combatants = current.combatants.map((item): RenderCombatantSnapshot => {
    const prior = byId.get(item.id); if (prior === undefined || prior.lifecycle !== item.lifecycle) return item;
    return Object.freeze({ ...item, position: Object.freeze({ x: prior.position.x + (item.position.x - prior.position.x) * t, y: prior.position.y + (item.position.y - prior.position.y) * t }), velocity: Object.freeze({ x: prior.velocity.x + (item.velocity.x - prior.velocity.x) * t, y: prior.velocity.y + (item.velocity.y - prior.velocity.y) * t }), facingRadians: interpolateAngle(prior.facingRadians, item.facingRadians, t) });
  });
  return Object.freeze({ ...current, combatants: Object.freeze(combatants) });
}
