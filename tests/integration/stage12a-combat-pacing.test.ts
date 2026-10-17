import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { aggregateStage12a, createStage12aConfiguration, runStage12aMatch } from "../../src/experiments/stage12a-combat-pacing.js";

test("Stage 12A controls are isolated and the baseline configuration remains exact",()=>{
  const seed="0000000000000000",base=createStandardMatchConfiguration(seed),control=createStage12aConfiguration(seed,"BASELINE"),half=createStage12aConfiguration(seed,"HALF_DAMAGE"),screened=createStage12aConfiguration(seed,"WIDE_SEPARATION");
  assert.deepEqual(control,base);assert.equal(half.rulesConfigurationHashSha256,base.rulesConfigurationHashSha256);assert.equal(half.versions,base.versions);
  assert.equal((half.combatants[0]!.equipment.find(x=>x.definition.kind==="weapon")!.definition as any).damage,(base.combatants[0]!.equipment.find(x=>x.definition.kind==="weapon")!.definition as any).damage*.5);
  assert.deepEqual(screened.arena.obstacles,base.arena.obstacles);assert.notDeepEqual(screened.arena.spawns,base.arena.spawns);assert.deepEqual(createStandardMatchConfiguration(seed),base);
});

test("Stage 12A observer and aggregation are deterministic and consume no additional baseline RNG",()=>{
  const seed="0000000000000001",a=runStage12aMatch(seed,"BASELINE"),b=runStage12aMatch(seed,"BASELINE");
  assert.equal(a.gameplay.eventHash,b.gameplay.eventHash);assert.equal(a.gameplay.finalStateHash,b.gameplay.finalStateHash);assert.equal(a.gameplay.rngDrawCount,b.gameplay.rngDrawCount);assert.equal(a.diagnosticHash,b.diagnosticHash);
  const x=aggregateStage12a("BASELINE",[a,b]),y=aggregateStage12a("BASELINE",[a,b]);assert.equal(x.analysisHash,y.analysisHash);
  assert.equal(x.deterministic.builds.reduce((n,v)=>n+v.appearances,0),16);assert.ok(x.deterministic.builds.every(v=>Number.isFinite(v.tacticalDecisionsPerLiveMinute)));
});

test("experimental variants are repeatable and expose tactical-opportunity attribution",()=>{
  for(const variant of ["HALF_DAMAGE","WIDE_SEPARATION"] as const){const a=runStage12aMatch("0000000000000002",variant),b=runStage12aMatch("0000000000000002",variant);assert.equal(a.gameplay.eventHash,b.gameplay.eventHash);assert.equal(a.diagnosticHash,b.diagnosticHash);assert.ok(a.diagnostic.combatants.every(c=>c.meaningfulAngularManeuvers<=c.angularAttempts));}
});
