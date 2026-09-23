import type { ArenaDefinition } from "../domain/arena.js";
import type { Vector2 } from "../domain/vector.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import { compareIds } from "../domain/ids.js";
import { distance } from "./geometry.js";
import { expandRectangle, positionValidForRadius, segmentClearForRadius } from "./path-clearance.js";

export interface PathNode { readonly id: string; readonly position: Vector2 }

export function buildNavigationNodes(
  arena: ArenaDefinition,
  start: Vector2,
  goal: Vector2,
  radius: number,
): PathNode[] {
  const nodes: PathNode[] = [
    { id: "00:start", position: { ...start } },
    { id: "01:goal", position: { ...goal } },
  ];
  const margin = MOVEMENT_CONFIG.waypointMargin;
  for (const obstacle of [...arena.obstacles].sort((a, b) => compareIds(a.id, b.id))) {
    const expanded = expandRectangle(obstacle, radius + margin);
    const candidates: PathNode[] = [
      { id: `${obstacle.id}:ne`, position: { x: expanded.maxX, y: expanded.maxY } },
      { id: `${obstacle.id}:nw`, position: { x: expanded.minX, y: expanded.maxY } },
      { id: `${obstacle.id}:se`, position: { x: expanded.maxX, y: expanded.minY } },
      { id: `${obstacle.id}:sw`, position: { x: expanded.minX, y: expanded.minY } },
    ];
    nodes.push(...candidates.filter(({ position }) => positionValidForRadius(arena, position, radius)));
  }
  return nodes.sort((a, b) => compareIds(a.id, b.id));
}

export function findPath(
  arena: ArenaDefinition,
  start: Vector2,
  goal: Vector2,
  radius: number,
): Vector2[] | undefined {
  if (!positionValidForRadius(arena, goal, radius)) return undefined;
  if (segmentClearForRadius(arena, start, goal, radius)) return [{ ...goal }];
  const nodes = buildNavigationNodes(arena, start, goal, radius);
  const startNode = nodes.find(({ id }) => id === "00:start")!;
  const goalNode = nodes.find(({ id }) => id === "01:goal")!;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const open = new Set<string>([startNode.id]);
  const closed = new Set<string>();
  const cameFrom = new Map<string, string>();
  const g = new Map<string, number>([[startNode.id, 0]]);

  while (open.size > 0) {
    const currentId = [...open].sort((left, right) => {
      const leftNode = byId.get(left)!;
      const rightNode = byId.get(right)!;
      const leftG = g.get(left) ?? Infinity;
      const rightG = g.get(right) ?? Infinity;
      const fDifference = leftG + distance(leftNode.position, goal) -
        (rightG + distance(rightNode.position, goal));
      if (Math.abs(fDifference) > 1e-9) return fDifference;
      if (Math.abs(leftG - rightG) > 1e-9) return leftG - rightG;
      return compareIds(left, right);
    })[0]!;
    if (currentId === goalNode.id) {
      const path: Vector2[] = [];
      let cursor = currentId;
      while (cursor !== startNode.id) {
        path.push({ ...byId.get(cursor)!.position });
        cursor = cameFrom.get(cursor)!;
      }
      return path.reverse();
    }
    open.delete(currentId);
    closed.add(currentId);
    const current = byId.get(currentId)!;
    for (const neighbor of nodes) {
      if (neighbor.id === currentId || closed.has(neighbor.id)) continue;
      if (!segmentClearForRadius(arena, current.position, neighbor.position, radius)) continue;
      const tentative = (g.get(currentId) ?? Infinity) + distance(current.position, neighbor.position);
      const known = g.get(neighbor.id) ?? Infinity;
      if (tentative < known - 1e-9 ||
          (Math.abs(tentative - known) <= 1e-9 && compareIds(currentId, cameFrom.get(neighbor.id) ?? "~") < 0)) {
        cameFrom.set(neighbor.id, currentId);
        g.set(neighbor.id, tentative);
        open.add(neighbor.id);
      }
    }
  }
  return undefined;
}
