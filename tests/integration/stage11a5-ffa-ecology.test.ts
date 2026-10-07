import assert from "node:assert/strict";
import test from "node:test";
import { aggregateStage11a5, buildCatalog, runStage11a5Match } from "../../src/diagnostics/stage11a5-ffa-ecology.js";
import { runHeadlessMatch } from "../../src/headless/single-match.js";

test("Stage 11A.5 observer preserves authoritative events state telemetry and RNG",()=>{const seed="0000000000000000",observed=runStage11a5Match(seed).gameplay,control=runHeadlessMatch(seed);assert.equal(observed.eventHash,control.eventHash);assert.equal(observed.finalStateHash,control.finalStateHash);assert.equal(observed.telemetryHash,control.telemetryHash);assert.equal(observed.rngDrawCount,control.rngDrawCount);});

test("build catalog derives all four benchmark capabilities and directional armor",()=>{const catalog=buildCatalog();assert.equal(catalog.length,4);for(const b of catalog){assert.equal(Object.values(b.chassis.armor).reduce((a,n)=>a+n,0),b.chassis.totalArmor);assert.equal(b.chassis.totalDurability,b.chassis.totalArmor+b.chassis.structure);assert.ok(b.weapons.length>0);}});

test("aggregation normalizes repeated builds and accounts for placements",()=>{const runs=[runStage11a5Match("0000000000000000"),runStage11a5Match("0000000000000001")],a=aggregateStage11a5(runs);assert.equal(a.deterministic.builds.length,4);for(const b of a.deterministic.builds){assert.equal(b.appearances,4);assert.ok(b.placement.mean>=1&&b.placement.mean<=8);assert.ok(b.winRate>=0&&b.winRate<=1);}});

test("attention interaction directional attribution and replay selection repeat",()=>{const runs=[runStage11a5Match("0000000000000002"),runStage11a5Match("0000000000000003")],a=aggregateStage11a5(runs),b=aggregateStage11a5(runs);assert.equal(a.analysisHash,b.analysisHash);assert.deepEqual(a.deterministic.replaySeeds,b.deterministic.replaySeeds);assert.ok(a.deterministic.interactions.length>0);assert.ok(a.deterministic.interactions.every(x=>x.targetTicks>=0&&x.attacks>=x.hits));for(const build of a.deterministic.builds){assert.ok(build.attention.meanConcurrentAttackers>=0);assert.ok(Object.values(build.directional.presentation).every(x=>x>=0&&x<=1));}});
