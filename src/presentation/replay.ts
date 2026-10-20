import { canonicalJson } from "../core/canonical-json.js";
import { canonicalSha256 } from "../core/hashes.js";
import type { RenderEvent, RenderSnapshot } from "./snapshot.js";
import type { SandboxConfiguration } from "./sandbox-host.js";

export const RENDER_REPLAY_VERSION = "render-replay-v1" as const;
export interface RenderReplayFrame { readonly snapshot: RenderSnapshot; readonly events: readonly RenderEvent[]; }
export interface RenderReplayV1 { readonly formatVersion: typeof RENDER_REPLAY_VERSION; readonly metadata: { readonly simulatorVersion: string; readonly rulesVersion: string; readonly rulesConfigurationHash: string; readonly seed: string; readonly arenaIdentity: string; readonly sandboxConfiguration?: SandboxConfiguration; readonly snapshotSchemaVersion: "render-snapshot-v1"; readonly tickRate: number; readonly startTick: number; readonly endTick: number; readonly result?: RenderSnapshot["finish"]; readonly combatants: readonly { id: string; buildId: string; assetId: string }[] }; readonly frames: readonly RenderReplayFrame[]; readonly streamHash: string; }
export type ReplayDraft = Omit<RenderReplayV1, "streamHash">;
export interface ReplayMarker { readonly frameIndex: number; readonly tick: number; readonly type: "DESTROYED"; readonly label: string; readonly targetId?: string; }

export function replayStreamHash(replay: ReplayDraft): string { return canonicalSha256(replay); }
export function finalizeReplay(draft: ReplayDraft): RenderReplayV1 { return Object.freeze({ ...draft, streamHash: replayStreamHash(draft) }); }
export function serializeReplay(replay: RenderReplayV1): string { return canonicalJson(replay) + "\n"; }

function assertSnapshot(snapshot: RenderSnapshot, index: number): void {
  if (snapshot?.schemaVersion !== "render-snapshot-v1") throw new Error(`Frame ${index}: unsupported snapshot schema`);
  if (!Number.isSafeInteger(snapshot.tick) || snapshot.tick < 0) throw new Error(`Frame ${index}: invalid tick`);
  if (!Number.isFinite(snapshot.simulationSeconds) || !Number.isFinite(snapshot.tickRate) || snapshot.tickRate <= 0) throw new Error(`Frame ${index}: invalid timing`);
  if (!Array.isArray(snapshot.combatants) || snapshot.arena === undefined || !Number.isFinite(snapshot.arena.width) || !Number.isFinite(snapshot.arena.height)) throw new Error(`Frame ${index}: invalid snapshot structure`);
}

export function validateReplay(replay: RenderReplayV1): void {
  if (replay?.formatVersion !== RENDER_REPLAY_VERSION) throw new Error(`Unsupported replay format ${String(replay?.formatVersion)}`);
  if (!Array.isArray(replay.frames) || replay.frames.length === 0) throw new Error("Replay requires at least one frame");
  if (!Number.isFinite(replay.metadata.tickRate) || replay.metadata.tickRate <= 0) throw new Error("Replay tick rate must be positive");
  let prior = -1;
  replay.frames.forEach((frame, index) => { assertSnapshot(frame.snapshot, index); if (!Array.isArray(frame.events)) throw new Error(`Frame ${index}: invalid event list`); if (frame.snapshot.tick <= prior) throw new Error(`Frame ${index}: ticks must be strictly increasing`); prior = frame.snapshot.tick; for (const event of frame.events) if (!Number.isSafeInteger(event.tick) || event.tick > frame.snapshot.tick) throw new Error(`Frame ${index}: invalid event tick`); });
  const first = replay.frames[0]!.snapshot.tick, last = replay.frames.at(-1)!.snapshot.tick;
  if (replay.metadata.startTick !== first || replay.metadata.endTick !== last) throw new Error("Replay metadata tick bounds do not match frames");
}

export function deserializeReplay(text: string): RenderReplayV1 {
  let value: RenderReplayV1; try { value = JSON.parse(text) as RenderReplayV1; } catch { throw new Error("Replay is not valid JSON"); }
  validateReplay(value);
  const { streamHash, ...draft } = value;
  if (typeof streamHash !== "string" || replayStreamHash(draft) !== streamHash) throw new Error("Replay stream hash mismatch");
  return Object.freeze(value);
}

export class ReplayIndex {
  public readonly ticks: readonly number[];
  public readonly markers: readonly ReplayMarker[];
  public constructor(public readonly replay: RenderReplayV1) {
    validateReplay(replay);
    this.ticks = Object.freeze(replay.frames.map((frame) => frame.snapshot.tick));
    this.markers = Object.freeze(replay.frames.flatMap((frame, frameIndex) => frame.events.filter((event) => event.type === "DESTROYED").map((event) => Object.freeze({ frameIndex, tick: event.tick, type: "DESTROYED" as const, label: `${event.targetId ?? "Combatant"} destroyed`, ...(event.targetId === undefined ? {} : { targetId: event.targetId }) }))));
  }
  public nearestFrameForTick(tick: number): number {
    if (!Number.isFinite(tick)) throw new Error("Seek tick must be finite");
    let low = 0, high = this.ticks.length;
    while (low < high) { const middle = (low + high) >>> 1; if (this.ticks[middle]! < tick) low = middle + 1; else high = middle; }
    if (low === 0) return 0;
    if (low === this.ticks.length) return low - 1;
    return tick - this.ticks[low - 1]! <= this.ticks[low]! - tick ? low - 1 : low;
  }
  public clampFrame(index: number): number { if (!Number.isFinite(index)) throw new Error("Seek frame must be finite"); return Math.max(0, Math.min(this.replay.frames.length - 1, Math.round(index))); }
  public transientEvents(frameIndex: number, durationSeconds = .5): readonly RenderEvent[] {
    const at = this.clampFrame(frameIndex), currentTick = this.ticks[at]!, minimum = currentTick - Math.ceil(this.replay.metadata.tickRate * durationSeconds), output: RenderEvent[] = [];
    for (let index = at; index >= 0 && this.ticks[index]! >= minimum; index--) for (const event of this.replay.frames[index]!.events) if (event.tick >= minimum && event.tick <= currentTick) output.push(event);
    return Object.freeze(output.sort((a, b) => a.tick - b.tick || a.sequence - b.sequence));
  }
}
