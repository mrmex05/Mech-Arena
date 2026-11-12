import type {RenderEvent,RenderSnapshot} from "./snapshot.js";

export const CAMERA_HOLD_TICKS=180;
export type CameraReason="ELIMINATION"|"DAMAGE"|"ATTACK"|"WINNER"|"ACTIVE_CLUSTER";
export interface DirectedCamera {readonly panX:number;readonly panY:number;readonly zoom:number;readonly focusIds:readonly string[];readonly reason:CameraReason;}

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const priority=(event:RenderEvent)=>event.type==="DESTROYED"?4:event.type==="ARMOR_DAMAGE"||event.type==="STRUCTURE_DAMAGE"?3:event.type==="HIT"?2:event.type==="FIRE"?1:0;

function frame(snapshot:RenderSnapshot,ids:readonly string[],reason:CameraReason):DirectedCamera{
  const points=ids.map(id=>snapshot.combatants.find(c=>c.id===id)?.position).filter((p):p is NonNullable<typeof p>=>p!==undefined);
  if(points.length===0)return cluster(snapshot);
  const x=points.reduce((sum,p)=>sum+p.x,0)/points.length,y=points.reduce((sum,p)=>sum+p.y,0)/points.length;
  const span=Math.max(12,...points.flatMap(a=>points.map(b=>Math.hypot(a.x-b.x,a.y-b.y))));
  return Object.freeze({panX:x===0?0:-x,panY:y===0?0:-y,zoom:clamp(42/span,.85,1.75),focusIds:Object.freeze([...ids]),reason});
}

function cluster(snapshot:RenderSnapshot):DirectedCamera{
  const active=snapshot.combatants.filter(c=>c.lifecycle==="ACTIVE"),subjects=active.length>0?active:snapshot.combatants;
  const x=subjects.reduce((sum,c)=>sum+c.position.x,0)/subjects.length,y=subjects.reduce((sum,c)=>sum+c.position.y,0)/subjects.length;
  const spanX=Math.max(20,...subjects.map(c=>Math.abs(c.position.x-x)*2)),spanY=Math.max(20,...subjects.map(c=>Math.abs(c.position.y-y)*2));
  return Object.freeze({panX:x===0?0:-x,panY:y===0?0:-y,zoom:clamp(Math.min(92/spanX,66/spanY),.75,1.25),focusIds:Object.freeze(subjects.map(c=>c.id)),reason:"ACTIVE_CLUSTER"});
}

export class CameraDirector{
  private enabled=true;private focusIds:readonly string[]=[];private focusUntilTick=-1;private lastTick=-1;private reason:CameraReason="ACTIVE_CLUSTER";
  public isEnabled(){return this.enabled;}
  public setEnabled(value:boolean){this.enabled=value;if(value)this.reset();}
  public manualOverride(){this.enabled=false;this.reset();}
  public reset(){this.focusIds=[];this.focusUntilTick=-1;this.lastTick=-1;this.reason="ACTIVE_CLUSTER";}
  public direct(snapshot:RenderSnapshot,events:readonly RenderEvent[]):DirectedCamera{
    if(snapshot.tick<this.lastTick)this.reset();
    this.lastTick=snapshot.tick;
    if(snapshot.finish?.winnerId!==undefined)return frame(snapshot,[snapshot.finish.winnerId],"WINNER");
    const event=[...events].filter(e=>priority(e)>0).sort((a,b)=>priority(b)-priority(a)||b.sequence-a.sequence)[0];
    if(event!==undefined){this.focusIds=[event.sourceId,event.targetId].filter((id):id is string=>id!==undefined);this.focusUntilTick=snapshot.tick+CAMERA_HOLD_TICKS;this.reason=event.type==="DESTROYED"?"ELIMINATION":event.type.includes("DAMAGE")?"DAMAGE":"ATTACK";}
    if(this.focusIds.length>0&&snapshot.tick<=this.focusUntilTick)return frame(snapshot,this.focusIds,this.reason);
    this.focusIds=[];
    return cluster(snapshot);
  }
}
