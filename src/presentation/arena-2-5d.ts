import { directionForFacing, type SpriteDirection } from "./sprite-direction.js";

export interface Arena25DCamera {
  readonly yawRadians: number;
  readonly tiltRadians: number;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

export interface ProjectedArenaPoint {
  readonly x: number;
  readonly y: number;
  /** Larger values are nearer the camera and therefore draw later. */
  readonly depth: number;
  readonly pixelsPerWorldUnit: number;
}

export interface ProjectionViewport {
  readonly width: number;
  readonly height: number;
  readonly arenaWidth: number;
  readonly arenaHeight: number;
}

function rotatedCoordinates(x: number, y: number, camera: Arena25DCamera): { right: number; forward: number } {
  const translatedX = x + camera.panX;
  const translatedY = y + camera.panY;
  const cos = Math.cos(camera.yawRadians);
  const sin = Math.sin(camera.yawRadians);
  return {
    right: translatedX * cos + translatedY * sin,
    forward: -translatedX * sin + translatedY * cos,
  };
}

export function projectArenaPoint(
  viewport: ProjectionViewport,
  camera: Arena25DCamera,
  x: number,
  y: number,
  visualHeight = 0,
): ProjectedArenaPoint {
  const tilt = Math.max(Math.PI / 12, Math.min(Math.PI / 2, camera.tiltRadians));
  const projectedArenaHeight = viewport.arenaHeight * Math.sin(tilt) + 18;
  const scale = Math.min(viewport.width / viewport.arenaWidth, viewport.height / projectedArenaHeight) * 0.82 * camera.zoom;
  const rotated = rotatedCoordinates(x, y, camera);
  return Object.freeze({
    x: viewport.width / 2 + rotated.right * scale,
    y: viewport.height * 0.56 - rotated.forward * Math.sin(tilt) * scale - visualHeight * Math.cos(tilt) * scale,
    depth: -rotated.forward,
    pixelsPerWorldUnit: scale,
  });
}

export function arenaDepth(x: number, y: number, camera: Arena25DCamera): number {
  return -rotatedCoordinates(x, y, camera).forward;
}

/**
 * Directional artwork is an upright camera-facing billboard. Rotate the
 * authoritative world heading into camera space; never rotate or mutate the
 * authoritative facing itself.
 */
export function cameraRelativeSpriteDirection(facingRadians: number, cameraYawRadians: number): SpriteDirection {
  return directionForFacing(facingRadians - cameraYawRadians);
}

export function sortedDepthIds(items: readonly { readonly id: string; readonly x: number; readonly y: number }[], camera: Arena25DCamera): readonly string[] {
  return Object.freeze([...items].sort((a, b) => arenaDepth(a.x, a.y, camera) - arenaDepth(b.x, b.y, camera) || a.id.localeCompare(b.id)).map((item) => item.id));
}

export function normalizeCameraYaw(value: number): number {
  const tau = Math.PI * 2;
  return ((value + Math.PI) % tau + tau) % tau - Math.PI;
}
