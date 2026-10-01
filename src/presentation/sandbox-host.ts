import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import { toRenderEvents, toRenderSnapshot, type RenderSnapshot } from "./snapshot.js";

export class SandboxMatchHost {
  private match: MatchState; private previous: RenderSnapshot; private current: RenderSnapshot;
  private paused = true; private speed = 1; private eventCursor = 0; private pendingEvents = toRenderEvents([]);
  public constructor(seed = "0000000000000000") { this.match = initializeMatch(createStandardMatchConfiguration(seed)); this.current = toRenderSnapshot(this.match); this.previous = this.current; }
  public frame(): object { return Object.freeze({ previous: this.previous, current: this.current, events: this.pendingEvents, paused: this.paused, speed: this.speed }); }
  public advance(ticks = 1): void { if (this.paused || this.match.phase === MatchPhase.FINISHED) return; for (let i=0;i<ticks && (this.match.phase as MatchPhase)!==MatchPhase.FINISHED;i++) { this.previous=this.current; stepMatch(this.match,{fireControlMode:"BALANCED_AUTONOMOUS"}); this.current=toRenderSnapshot(this.match); } this.pendingEvents=toRenderEvents(this.match.events,this.eventCursor); this.eventCursor=this.match.eventSequence; }
  public command(command: string, value?: unknown): void { if(command==="pause")this.paused=true; else if(command==="resume")this.paused=false; else if(command==="speed"&&[.25,.5,1,2,4].includes(Number(value)))this.speed=Number(value); else if(command==="restart")this.reset(this.match.configuration.seedHex64); else if(command==="seed")this.reset(String(value)); else throw new Error("Unsupported sandbox command"); }
  public reset(seed: string): void { this.match=initializeMatch(createStandardMatchConfiguration(seed));this.current=toRenderSnapshot(this.match);this.previous=this.current;this.eventCursor=0;this.pendingEvents=toRenderEvents([]);this.paused=true; }
  public playbackSpeed(): number{return this.speed;}
  public tickRate(): number{return this.match.configuration.rules.tickRate;}
  public authoritativeStateForTest(): MatchState{return this.match;}
}
