import { canonicalJson } from "../core/canonical-json.js";
import { canonicalSha256 } from "../core/hashes.js";
import type { RenderEvent, RenderSnapshot } from "./snapshot.js";

export const RENDER_REPLAY_VERSION="render-replay-v1" as const;
export interface RenderReplayFrame { readonly snapshot:RenderSnapshot; readonly events:readonly RenderEvent[]; }
export interface RenderReplayV1 { readonly formatVersion:typeof RENDER_REPLAY_VERSION; readonly metadata:{readonly simulatorVersion:string;readonly rulesVersion:string;readonly rulesConfigurationHash:string;readonly seed:string;readonly arenaIdentity:string;readonly snapshotSchemaVersion:"render-snapshot-v1";readonly tickRate:number;readonly startTick:number;readonly endTick:number;readonly result?:RenderSnapshot["finish"];readonly combatants:readonly {id:string;buildId:string;assetId:string}[]};readonly frames:readonly RenderReplayFrame[];readonly streamHash:string; }
export type ReplayDraft=Omit<RenderReplayV1,"streamHash">;
export function replayStreamHash(replay:ReplayDraft):string{return canonicalSha256(replay);}
export function finalizeReplay(draft:ReplayDraft):RenderReplayV1{return Object.freeze({...draft,streamHash:replayStreamHash(draft)});}
export function serializeReplay(replay:RenderReplayV1):string{return canonicalJson(replay)+"\n";}
export function deserializeReplay(text:string):RenderReplayV1{const value=JSON.parse(text) as RenderReplayV1;if(value.formatVersion!==RENDER_REPLAY_VERSION)throw new Error(`Unsupported replay format ${String(value.formatVersion)}`);if(!Array.isArray(value.frames)||value.frames.length===0)throw new Error("Replay requires frames");if(value.frames.some(f=>f.snapshot.schemaVersion!=="render-snapshot-v1"))throw new Error("Unsupported snapshot schema");const{streamHash,...draft}=value;if(replayStreamHash(draft)!==streamHash)throw new Error("Replay stream hash mismatch");return Object.freeze(value);}
