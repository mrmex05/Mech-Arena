import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SPRITE_DIRECTIONS, type SpriteDirection } from "./sprite-direction.js";
export { SPRITE_DIRECTIONS, directionForFacing, type SpriteDirection } from "./sprite-direction.js";

export type RenderMode = "AUTO"|"SPRITES"|"PRIMITIVES";

export interface MechSpriteDescriptor {
  readonly id:string; readonly chassisId:string; readonly buildId:string;
  readonly sourceWidth:96; readonly sourceHeight:96;
  readonly anchor:Readonly<{x:number;y:number}>;
  readonly groundCenter:Readonly<{x:number;y:number}>;
  readonly visualWorldDiameter:number;
  readonly files:Readonly<Partial<Record<SpriteDirection,string>>>;
  readonly development?:boolean;
}
export interface MechAssetManifest { readonly schemaVersion:"mech-asset-manifest-v1"; readonly assets:readonly MechSpriteDescriptor[]; }
export interface AssetValidation { readonly id:string; readonly status:"COMPLETE"|"PARTIAL"|"MISSING"|"INVALID"; readonly present:readonly SpriteDirection[]; readonly missing:readonly SpriteDirection[]; readonly errors:readonly string[]; }

export function validateDescriptor(d:MechSpriteDescriptor):readonly string[]{const errors:string[]=[];if(d.sourceWidth!==96||d.sourceHeight!==96)errors.push("descriptor source dimensions must be 96x96");if(!Number.isFinite(d.anchor.x)||!Number.isFinite(d.anchor.y)||d.anchor.x<0||d.anchor.x>1||d.anchor.y<0||d.anchor.y>1)errors.push("anchor must be normalized within [0,1]");if(!Number.isFinite(d.groundCenter.x)||!Number.isFinite(d.groundCenter.y)||d.groundCenter.x<0||d.groundCenter.x>1||d.groundCenter.y<0||d.groundCenter.y>1)errors.push("groundCenter must be normalized within [0,1]");if(!Number.isFinite(d.visualWorldDiameter)||d.visualWorldDiameter<=0)errors.push("visualWorldDiameter must be positive");for(const key of Object.keys(d.files))if(!SPRITE_DIRECTIONS.includes(key as SpriteDirection))errors.push(`unknown direction ${key}`);return errors;}
function pngInfo(bytes:Buffer):{width:number;height:number;alpha:boolean}|undefined{if(bytes.length<26||bytes.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||bytes.subarray(12,16).toString("ascii")!=="IHDR")return undefined;const color=bytes[25]!;return{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),alpha:color===4||color===6};}
export function validateAssetSet(root:string,d:MechSpriteDescriptor):AssetValidation {const errors=[...validateDescriptor(d)],present:SpriteDirection[]=[],missing:SpriteDirection[]=[];for(const dir of SPRITE_DIRECTIONS){const rel=d.files[dir];if(rel===undefined){missing.push(dir);continue;}try{const info=pngInfo(readFileSync(join(root,rel)));if(info===undefined)errors.push(`${dir}: not a PNG`);else if(info.width!==96||info.height!==96)errors.push(`${dir}: expected 96x96, got ${info.width}x${info.height}`);else if(!info.alpha)errors.push(`${dir}: PNG lacks alpha channel`);else present.push(dir);}catch{missing.push(dir);}}const status=errors.length?"INVALID":present.length===8?"COMPLETE":present.length?"PARTIAL":"MISSING";return{id:d.id,status,present,missing,errors};}
export function loadAssetManifest(path:string):MechAssetManifest {const value=JSON.parse(readFileSync(path,"utf8")) as MechAssetManifest;if(value.schemaVersion!=="mech-asset-manifest-v1"||!Array.isArray(value.assets))throw new Error("Unsupported mech asset manifest");const ids=new Set<string>();for(const asset of value.assets){if(ids.has(asset.id))throw new Error(`Duplicate asset id ${asset.id}`);ids.add(asset.id);const errors=validateDescriptor(asset);if(errors.length)throw new Error(`${asset.id}: ${errors.join(", ")}`);}return value;}
