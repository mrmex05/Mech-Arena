import { hashArenaDefinition } from "../arena/arena-hash.js";
import { normalizeArenaDefinition } from "../arena/normalization.js";
import { BUILD_DEFINITIONS } from "../content/builds.js";
import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { instantiateBuild } from "../content/standard-benchmark.js";
import { canonicalSha256 } from "../core/hashes.js";
import { asId } from "../domain/ids.js";
import type { HeadlessMatchResult } from "../domain/batch.js";
import type { MatchConfiguration } from "../domain/match.js";
import { generateSeedSeries, SEED_SERIES_VERSION } from "../headless/seed-series.js";
import { runHeadlessMatch } from "../headless/single-match.js";
import { initializeMatch } from "../core/initialize-match.js";
import { stepMatch } from "../core/step-match.js";
import { MatchPhase } from "../domain/match.js";
import { finalizeHeadlessMatchResult } from "../headless/single-match.js";
import { mean, percentile } from "../reporting/statistics.js";
import { WEAPON_DEFINITIONS } from "../content/equipment.js";
import { DeterministicRng, normalizeSeedHex64 } from "../core/prng.js";

export const STAGE9A_SCHEMA = "stage9a-combat-analysis-v1" as const;
export const STAGE9A_CONTROL_HASH = "d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e";
export const STAGE9A_BUILD_IDS = Object.freeze(["light-skirmisher", "medium-generalist", "heavy-fire-support", "assault-brawler"] as const);
export const STAGE9A_DUEL_PAIRS = Object.freeze([
  ["spawn-01", "spawn-04"], ["spawn-02", "spawn-06"], ["spawn-03", "spawn-06"],
] as const);

function build(id: string) { const value = BUILD_DEFINITIONS.find((x) => x.id === id); if (!value) throw new Error(`Unknown build ${id}`); return value; }

export function createStage9aConfiguration(seed: string, buildIds: readonly string[], spawnIds?: readonly string[]): MatchConfiguration {
  const base = createStandardMatchConfiguration(seed);
  const combatants = buildIds.map((id, index) => instantiateBuild(asId<"CombatantId">(`combatant-${String(index + 1).padStart(2, "0")}`), build(id)));
  const arena = normalizeArenaDefinition(spawnIds === undefined ? base.arena : { ...base.arena, spawns: spawnIds.map((id) => {
    const spawn = base.arena.spawns.find((x) => x.id === id); if (!spawn) throw new Error(`Unknown spawn ${id}`); return spawn;
  }) });
  return { ...base, combatants, arena, arenaConfigurationHashSha256: hashArenaDefinition(arena), contentHashSha256: canonicalSha256({ diagnosticStage: STAGE9A_SCHEMA, productionContentHash: base.contentHashSha256, arena, buildIds }) };
}

export function runStage9aMatches(buildIds: readonly string[], count: number, startSeed: string, spawnIds?: readonly string[]): readonly HeadlessMatchResult[] {
  return Object.freeze(generateSeedSeries(startSeed, count).map((seed) => {
    const configuration=createStage9aConfiguration(seed,buildIds,spawnIds); if(buildIds.length===8)return runHeadlessMatch(seed,configuration);
    const match=initializeMatch(configuration,buildIds.length,configuration.arena.spawns.length); while(match.phase!==MatchPhase.FINISHED)stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"}); return finalizeHeadlessMatchResult(match);
  }));
}

export function generateDuelSeedSeries(startSeed: string, count: number, spawnPair: readonly string[]): readonly string[] {
  const wanted=[...spawnPair].sort().join("|"); const seeds:string[]=[]; let value=BigInt(`0x${normalizeSeedHex64(startSeed)}`);
  while(seeds.length<count){const seed=(value&0xffffffffffffffffn).toString(16).padStart(16,"0");const rng=new DeterministicRng(seed);const spawns=["spawn-01","spawn-02","spawn-03","spawn-04","spawn-05","spawn-06","spawn-07","spawn-08"];rng.shuffleInPlace(spawns,"spawn-shuffle");if(spawns.slice(0,2).sort().join("|")===wanted)seeds.push(seed);value++;}
  return Object.freeze(seeds);
}

export function runStage9aDuelMatches(buildIds: readonly string[], seeds: readonly string[]): readonly HeadlessMatchResult[] {
  return Object.freeze(seeds.map((seed)=>{const configuration=createStage9aConfiguration(seed,buildIds);const match=initializeMatch(configuration,2,8);while(match.phase!==MatchPhase.FINISHED)stepMatch(match,{fireControlMode:"BALANCED_AUTONOMOUS"});return finalizeHeadlessMatchResult(match);}));
}

function wilson(wins: number, n: number) { if (!n) return { low: 0, high: 0 }; const z=1.959963984540054, p=wins/n, d=1+z*z/n, c=(p+z*z/(2*n))/d, m=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d; return { low:c-m, high:c+m }; }
function sum<T>(values: readonly T[], f: (value:T)=>number) { return values.reduce((total,value)=>total+f(value),0); }

export function summarizeCombatants(matches: readonly HeadlessMatchResult[], key: (t:any)=>string) {
  const groups = new Map<string, any[]>();
  for (const match of matches) for (const t of match.telemetry.combatants) { const id=key(t); const list=groups.get(id)??[]; list.push({ match, t }); groups.set(id,list); }
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([id,rows])=>{ const liveTicks=sum(rows,r=>r.t.survivalTicks), liveMinutes=liveTicks/3600, targetTicks=sum(rows,r=>r.t.targetDistanceSamples), heatTicks=sum(rows,r=>r.t.heatSamples); const wins=rows.filter(r=>r.match.winnerId===r.t.combatantId).length; const placements=rows.flatMap(r=>r.t.placement===undefined?[]:[r.t.placement]); const attacks=sum(rows,r=>r.t.hits+r.t.misses); return { id, appearances:rows.length,wins,winRate:wins/rows.length,wilson95:wilson(wins,rows.length),averagePlacement:mean(placements),medianPlacement:percentile(placements,.5),kos:sum(rows,r=>r.t.kos),damageDealt:sum(rows,r=>r.t.damageDealt),damageTaken:sum(rows,r=>r.t.damageTaken),survivalSeconds:liveTicks/60/rows.length,damagePerLiveSecond:liveTicks?sum(rows,r=>r.t.damageDealt)/(liveTicks/60):0,kosPerLiveMinute:liveMinutes?sum(rows,r=>r.t.kos)/liveMinutes:0,shots:sum(rows,r=>r.t.shots),shotsPerLiveMinute:liveMinutes?sum(rows,r=>r.t.shots)/liveMinutes:0,resolvedAttacks:attacks,accuracy:attacks?sum(rows,r=>r.t.hits)/attacks:0,heat:{average:heatTicks?sum(rows,r=>r.t.heatIntegral)/heatTicks:0,maximum:Math.max(0,...rows.map(r=>r.t.maximumHeat)),normalPercent:heatTicks?sum(rows,r=>r.t.heatStateTicks.NORMAL)/heatTicks:0,hotPercent:heatTicks?sum(rows,r=>r.t.heatStateTicks.HOT)/heatTicks:0,criticalPercent:heatTicks?sum(rows,r=>r.t.heatStateTicks.CRITICAL)/heatTicks:0,withheld:sum(rows,r=>r.t.heatWithheld),withheldPerLiveMinute:liveMinutes?sum(rows,r=>r.t.heatWithheld)/liveMinutes:0},stationaryPercent:liveTicks?sum(rows,r=>r.t.stationaryTicks)/liveTicks:0,averageSpeed:liveTicks?sum(rows,r=>r.t.speedIntegral)/liveTicks:0,distanceTraveled:sum(rows,r=>r.t.distanceTraveled),targetDistance:targetTicks?sum(rows,r=>r.t.targetDistanceIntegral)/targetTicks:0,envelope:{below:targetTicks?sum(rows,r=>r.t.belowEnvelopeTicks)/targetTicks:0,within:targetTicks?sum(rows,r=>r.t.withinEnvelopeTicks)/targetTicks:0,above:targetTicks?sum(rows,r=>r.t.aboveEnvelopeTicks)/targetTicks:0},searchEpisodes:sum(rows,r=>r.t.searchEpisodes),searchTicks:sum(rows,r=>r.t.searchTicks),targetAcquisitions:sum(rows,r=>r.t.targetAcquisitions),targetSwitches:sum(rows,r=>r.t.targetSwitches),targetLosses:sum(rows,r=>r.t.targetLosses),dogpileThreePlusPercent:liveTicks?sum(rows,r=>r.t.dogpileTicks.threePlus)/liveTicks:0 }; });
}

export function summarizeMatches(matches: readonly HeadlessMatchResult[]) { const durations=matches.map(x=>x.durationSeconds); return { count:matches.length,outcomes:{combatVictory:matches.filter(x=>x.finishReason==="COMBAT_VICTORY").length,zeroSurvivor:matches.filter(x=>x.finishReason==="ZERO_SURVIVOR").length,hardTimeout:matches.filter(x=>x.finishReason==="HARD_TIMEOUT").length},duration:{mean:mean(durations),median:percentile(durations,.5),p90:percentile(durations,.9),p95:percentile(durations,.95),maximum:Math.max(...durations)},rngDraws:sum(matches,x=>x.rngDrawCount) }; }

export function summarizeWeapons(matches: readonly HeadlessMatchResult[]) { const map=new Map<string,any>(); for(const m of matches)for(const w of m.weapons){const x=map.get(w.weaponId)??{weaponId:w.weaponId,equippedInstances:0,physicalShots:0,resolvedAttacks:0,hits:0,misses:0,potentialDamage:0,actualDamage:0,armorDamage:0,structureDamage:0,heatGenerated:0,missileAttacks:0,missileHits:0,missileMisses:0};for(const k of Object.keys(x).filter(k=>k!=="weaponId"))x[k]+=w[k as keyof typeof w];map.set(w.weaponId,x);}return [...map.values()].sort((a,b)=>a.weaponId.localeCompare(b.weaponId)).map(w=>{const definition=WEAPON_DEFINITIONS.find(x=>x.id===w.weaponId);const attacksPerLaunch=definition?.resolutionKind==="partial-volley"?definition.missileCount!:1;const expectedResolved=w.physicalShots*attacksPerLaunch;return {...w,hitRate:w.resolvedAttacks?w.hits/w.resolvedAttacks:0,damagePerPhysicalLaunch:w.physicalShots?w.actualDamage/w.physicalShots:0,damagePerResolvedAttack:w.resolvedAttacks?w.actualDamage/w.resolvedAttacks:0,unresolvedAttacks:Math.max(0,expectedResolved-w.resolvedAttacks)};}); }

export function deterministicMatchEvidence(matches: readonly HeadlessMatchResult[]) { return matches.map(m=>({seed:m.seed,finishReason:m.finishReason,durationTicks:m.durationTicks,...(m.winnerId===undefined?{}:{winnerId:m.winnerId}),eventHash:m.eventHash,finalStateHash:m.finalStateHash,telemetryHash:m.telemetryHash,rngDrawCount:m.rngDrawCount})); }

export function stage9aAnalysisHash(value: unknown) { return canonicalSha256(value); }
export { SEED_SERIES_VERSION };
