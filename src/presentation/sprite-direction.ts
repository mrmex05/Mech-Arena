export const SPRITE_DIRECTIONS=["n","ne","e","se","s","sw","w","nw"] as const;
export type SpriteDirection=typeof SPRITE_DIRECTIONS[number];
/** Simulation angles are CCW from +X: E=0, N=+pi/2. Sectors are half-open at -22.5° + n*45°. */
export function directionForFacing(angle:number):SpriteDirection{if(!Number.isFinite(angle))throw new Error("Facing angle must be finite");const tau=Math.PI*2,normalized=((angle%tau)+tau)%tau,index=Math.floor((normalized+Math.PI/8)/(Math.PI/4))%8;return(["e","ne","n","nw","w","sw","s","se"] as const)[index]!;}
