import type {RenderSnapshot} from "./snapshot.js";

export type SpectatorStage="PRE_MATCH"|"COUNTDOWN"|"COMBAT"|"RESULTS"|"REPLAY";
export const STAGE14A_COUNTDOWN_SECONDS=3;

export function spectatorStage(snapshot:RenderSnapshot,mode:"LIVE"|"REPLAY",countdownTicks:number,started:boolean):SpectatorStage{
  if(mode==="REPLAY")return"REPLAY";
  if(snapshot.finish!==undefined)return"RESULTS";
  if(!started)return"PRE_MATCH";
  if(countdownTicks>0)return"COUNTDOWN";
  return"COMBAT";
}

export function countdownDisplay(countdownTicks:number,tickRate:number):number|null{return countdownTicks<=0?null:Math.ceil(countdownTicks/tickRate);}

export function healthPercent(snapshot:RenderSnapshot["combatants"][number]):number{
  const current=Object.values(snapshot.armor).reduce((sum,value)=>sum+value,0)+snapshot.structure;
  const maximum=Object.values(snapshot.armorMaximum).reduce((sum,value)=>sum+value,0)+snapshot.structureMaximum;
  return maximum===0?0:Math.max(0,Math.min(100,current/maximum*100));
}

export function resultRows(snapshot:RenderSnapshot){
  return [...snapshot.combatants].sort((a,b)=>(a.statistics.placement??99)-(b.statistics.placement??99)||a.id.localeCompare(b.id)).map(combatant=>Object.freeze({placement:combatant.statistics.placement??null,id:combatant.id,name:combatant.displayName,chassisClass:combatant.chassisClass,damageDealt:combatant.statistics.damageDealt,hits:combatant.statistics.hits,kos:combatant.statistics.kos,survived:combatant.lifecycle!=="DESTROYED"}));
}
