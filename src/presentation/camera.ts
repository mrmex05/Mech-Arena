import type { RenderSnapshot } from "./snapshot.js";

export interface CameraPan { readonly x: number; readonly y: number; }
export function followedCameraPan(snapshot: RenderSnapshot, selectedId: string | undefined, enabled: boolean, current: CameraPan): Readonly<{ pan: CameraPan; following: boolean; reason?: "NO_SELECTION" | "ABSENT" }> {
  if (!enabled) return Object.freeze({ pan: current, following: false });
  if (selectedId === undefined) return Object.freeze({ pan: current, following: false, reason: "NO_SELECTION" });
  const combatant = snapshot.combatants.find((item) => item.id === selectedId);
  if (combatant === undefined) return Object.freeze({ pan: current, following: false, reason: "ABSENT" });
  return Object.freeze({ pan: Object.freeze({ x: -combatant.position.x, y: -combatant.position.y }), following: true });
}
