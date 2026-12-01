import { ParticipantIngress } from "./participant-ingress.js";
import {SandboxMatchHost,STAGE13D_DEFAULT_CONFIGURATION,type PresentationFrame,type SandboxConfiguration} from "./sandbox-host.js";
import type {RenderReplayV1} from "./replay.js";

export type OperationMode="MANUAL"|"CONTINUOUS"|"EXTERNAL";
export type LoopPhase="WAITING"|"IDLE"|"COUNTDOWN"|"MATCH"|"RESULTS";
export interface SimulatedParticipant{readonly source?:string;readonly id:string;readonly displayName:string;}
export interface ActiveParticipant extends SimulatedParticipant{readonly combatantId:string;}
export interface CompletedMatchSummary{readonly matchId:string;readonly matchNumber:number;readonly seed:string;readonly participants:readonly ActiveParticipant[];readonly winnerParticipantId?:string;readonly placements:readonly {participantId:string;combatantId:string;placement:number|null}[];}
export interface LoopStatus{readonly mode:OperationMode;readonly phase:LoopPhase;readonly paused:boolean;readonly stopAfterCurrent:boolean;readonly matchNumber:number;readonly matchId?:string;readonly seed:string;readonly queuedParticipants:number;readonly activeRoster:readonly ActiveParticipant[];readonly history:readonly CompletedMatchSummary[];}
export type AutomatedPresentationFrame=PresentationFrame&{readonly automation:LoopStatus};

const simulatedNames=["NovaFox","IronMoth","PixelRook","SolarBear","TurboWren","ArcBadger","NeonLynx","CopperJay","VortexOwl","EmberWolf","AstroHare","ChromeYak","RiftOtter","StormKite","QuasarPuma","BoltCrane"];
const nextSeed=(base:string,index:number)=>BigInt.asUintN(64,BigInt(`0x${base}`)+BigInt(index)).toString(16).padStart(16,"0");

export class ContinuousMatchLoop{
  readonly ingress = new ParticipantIngress();
  private fillers = false;
  submit(input:unknown) {
    if(this.mode!=="EXTERNAL"){this.ingress.rejected++;return "disabled";}
    const active=this.phase==="COUNTDOWN"||this.phase==="MATCH"?this.activeRoster:[];
    return this.ingress.submit(input,active);
  }
  private host:SandboxMatchHost;private mode:OperationMode="MANUAL";private phase:LoopPhase="IDLE";private paused=true;private stopAfterCurrent=false;private matchNumber=0;private matchId?:string;private activeRoster:ActiveParticipant[]=[];private history:CompletedMatchSummary[]=[];private queue:SimulatedParticipant[]=[];private participantSequence=0;private intermissionTicks=0;private recordedCurrent=false;private speed=1;
  public constructor(private baseSeed="0000000000000000",private configuration:SandboxConfiguration=STAGE13D_DEFAULT_CONFIGURATION){this.host=new SandboxMatchHost(baseSeed,configuration);this.refill(16);}
  public enqueue(participant:SimulatedParticipant){if(this.queue.some(p=>p.id===participant.id)||this.activeRoster.some(p=>p.id===participant.id))return false;this.queue.push(Object.freeze({...participant}));return true;}
  public clearQueue(){this.queue=[];}
  public refill(target=16){while(this.queue.length<target){this.participantSequence++;const ordinal=this.participantSequence,name=simulatedNames[(ordinal-1)%simulatedNames.length]!;this.enqueue({id:`sim-viewer-${String(ordinal).padStart(4,"0")}`,displayName:`${name} ${Math.floor((ordinal-1)/simulatedNames.length)+1}`});}return this.queue.length;}
  public queueSnapshot(){return Object.freeze(this.queue.map(p=>Object.freeze({...p})));}
  public frame():AutomatedPresentationFrame{const frame=this.host.frame(),status:LoopStatus=Object.freeze({mode:this.mode,phase:this.phaseForFrame(frame),paused:this.paused,stopAfterCurrent:this.stopAfterCurrent,matchNumber:this.matchNumber,...(this.matchId===undefined?{}:{matchId:this.matchId}),seed:frame.current.seed,queuedParticipants:this.mode==="EXTERNAL"?this.ingress.count:this.queue.length, fillers:this.fillers,accepted:this.ingress.accepted,rejected:this.ingress.rejected,activeRoster:Object.freeze(this.activeRoster.map(p=>Object.freeze({...p}))),history:Object.freeze(this.history)});return Object.freeze({...frame,automation:status});}
  private phaseForFrame(frame:PresentationFrame):LoopPhase{if(this.phase==="WAITING"||this.phase==="RESULTS"||this.phase==="IDLE")return this.phase;return frame.spectatorStage==="COUNTDOWN"||frame.spectatorStage==="PRE_MATCH"?"COUNTDOWN":"MATCH";}
  private startNext(){if(this.mode==="EXTERNAL"&&!this.fillers&&this.ingress.count<8){this.phase="WAITING";this.paused=false;this.activeRoster=[];return;}
    this.refill(16);
    const roster:SimulatedParticipant[]=this.mode==="EXTERNAL"?this.ingress.take():[];
    roster.push(...this.queue.splice(0,8-roster.length));
    const seed=nextSeed(this.baseSeed,this.matchNumber);this.matchNumber++;this.matchId=`demo-${String(this.matchNumber).padStart(4,"0")}`;this.host=new SandboxMatchHost(seed,this.configuration,roster.map(p=>p.displayName));this.activeRoster=this.host.frame().current.combatants.map((c,index)=>Object.freeze({...roster[index]!,combatantId:c.id}));this.recordedCurrent=false;this.intermissionTicks=0;this.phase="COUNTDOWN";this.paused=false;this.host.command("speed",this.speed);this.host.command("resume");}
  private recordFinished(){if(this.recordedCurrent)return;const snapshot=this.host.frame().current,winner=snapshot.finish?.winnerId,byCombatant=new Map(this.activeRoster.map(p=>[p.combatantId,p])),winnerParticipant=winner===undefined?undefined:byCombatant.get(winner);const summary:CompletedMatchSummary=Object.freeze({matchId:this.matchId!,matchNumber:this.matchNumber,seed:snapshot.seed,participants:Object.freeze(this.activeRoster.map(p=>Object.freeze({...p}))),...(winnerParticipant===undefined?{}:{winnerParticipantId:winnerParticipant.id}),placements:Object.freeze(snapshot.combatants.map(c=>Object.freeze({participantId:byCombatant.get(c.id)!.id,combatantId:c.id,placement:c.statistics.placement??null})).sort((a,b)=>(a.placement??99)-(b.placement??99)))});this.history=[...this.history,summary].slice(-10);this.recordedCurrent=true;this.phase="RESULTS";this.intermissionTicks=this.host.tickRate()*5;}
  public advance(ticks=1){if(this.paused)return;if(this.phase==="WAITING"){this.startNext();return;}if(this.phase==="RESULTS"){if(this.mode==="MANUAL")return;this.intermissionTicks=Math.max(0,this.intermissionTicks-ticks);if(this.intermissionTicks===0){if(this.stopAfterCurrent){this.phase="IDLE";this.paused=true;this.stopAfterCurrent=false;}else this.startNext();}return;}if(this.phase==="IDLE")return;this.host.advance(ticks);if(this.host.frame().current.finish!==undefined){if(this.mode!=="MANUAL")this.recordFinished();else this.phase="RESULTS";}}
  public command(command:string,value?:unknown){
    if(command==="fillers"){this.fillers=value===true;return;}
    if(command==="loop-mode"){if(value!=="MANUAL"&&value!=="CONTINUOUS"&&value!=="EXTERNAL")throw new Error("Invalid operation mode");if(this.phase==="RESULTS"&&this.mode==="MANUAL")this.phase="IDLE";if(this.phase!=="IDLE")throw new Error("Stop the current loop before changing mode");this.mode=value;return;}
    if(command==="loop-start"){this.command("resume");return;}
    if(command==="loop-pause"||command==="pause"){this.paused=true;this.host.command("pause");return;}
    if(command==="loop-resume"||command==="resume"){if(this.mode!=="MANUAL"&&this.phase==="IDLE")this.startNext();else{if(this.mode==="MANUAL"&&this.phase==="IDLE")this.phase="MATCH";this.paused=false;this.host.command("resume");}return;}
    if(command==="loop-stop-after"){if(this.phase==="WAITING"){this.command("loop-stop-now");return;}this.stopAfterCurrent=true;return;}
    if(command==="loop-stop-now"){this.paused=true;this.host.command("pause");this.phase="IDLE";this.stopAfterCurrent=false;return;}
    if(command==="speed"){this.speed=Number(value);this.host.command(command,value);return;}
    if(command==="configuration"){if(this.mode!=="MANUAL"&&this.phase!=="IDLE")throw new Error("Stop the loop before changing configuration");const next=value as SandboxConfiguration;this.configuration=next;this.host.command(command,value);this.phase="IDLE";this.paused=true;return;}
    if(command==="seed"){if(this.mode!=="MANUAL"&&this.phase!=="IDLE")throw new Error("Stop the loop before changing seed");this.baseSeed=String(value);this.matchNumber=0;this.history=[];this.host.command(command,value);this.phase="IDLE";this.paused=true;return;}
    if(command==="restart"){if(this.mode!=="MANUAL")throw new Error("Same-seed restart is available in Manual mode");this.host.command(command,value);this.phase="IDLE";this.paused=true;return;}
    this.host.command(command,value);
  }
  public playbackSpeed(){return this.host.playbackSpeed();}public tickRate(){return this.host.tickRate();}public exportReplay(){return this.host.exportReplay();}
  public loadReplay(input:string|RenderReplayV1){this.mode="MANUAL";this.phase="IDLE";this.paused=true;this.activeRoster=[];this.host.loadReplay(input);}
  public hostForTest(){return this.host;}
}
