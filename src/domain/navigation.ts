import type { Vector2 } from "./vector.js";

export type NavigationStatus = "MOVING" | "ARRIVED" | "BLOCKED" | "UNREACHABLE";

export interface MovementDiagnostics {
  pathRequests: number;
  pathFailures: number;
  replans: number;
  blockedTicks: number;
  recoveryAttempts: number;
}

export interface NavigationState {
  objective: Vector2;
  path: Vector2[];
  waypointIndex: number;
  status: NavigationStatus;
  previousWaypointDistance: number;
  consecutiveBlockedTicks: number;
  retryAfterTick: number;
  diagnostics: MovementDiagnostics;
}
