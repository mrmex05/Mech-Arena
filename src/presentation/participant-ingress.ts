export interface ParticipantJoinEvent {
  source: string;
  externalUserId: string;
  displayName: string;
  eventId: string;
}

export class ParticipantIngress {
  private waiting: {id:string; displayName:string; source:string}[] = [];
  private seen = new Set<string>();
  private attempts: number[] = [];
  accepted = 0;
  rejected = 0;
  get count() { return this.waiting.length; }
  take() { return this.waiting.splice(0,8); }

  submit(input: unknown, active: readonly {id:string}[], now = Date.now()) {
    const reject = (reason:string) => { this.rejected++; return reason; };
    this.attempts = this.attempts.filter(t => now-t < 60000);
    if (this.attempts.length >= 120) return reject("rate-limit");
    this.attempts.push(now);
    const e = input as Partial<ParticipantJoinEvent> | null;
    const token = (v:unknown): v is string => typeof v==="string" && /^[A-Za-z0-9_.-]{1,64}$/.test(v);
    if (!e || !token(e.source) || !token(e.externalUserId) || !token(e.eventId) || typeof e.displayName!=="string" || e.displayName.length>128) return reject("invalid");
    const displayName = e.displayName.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} ._-]/gu,"").trim().replace(/ +/g," ");
    if (!displayName || [...displayName].length>40) return reject("invalid");
    const source=e.source.toLowerCase(), id="external:"+source+":"+e.externalUserId, event=source+":"+e.eventId;
    if (this.seen.has(event)) return reject("duplicate-event");
    if (active.some(p=>p.id===id)) return reject("active");
    if (this.waiting.some(p=>p.id===id)) return reject("queued");
    if (this.count>=64) return reject("full");
    this.waiting.push({id,source,displayName});
    this.seen.add(event);
    if (this.seen.size>1024) this.seen.delete(this.seen.values().next().value!);
    this.accepted++;
    return "accepted";
  }
}
