import assert from "node:assert/strict";
import test from "node:test";
import {hashFinalState} from "../../src/core/snapshots.js";
import {MatchPhase} from "../../src/domain/match.js";
import {hashEventStream} from "../../src/events/event-serialization.js";
import {runHeadlessMatch} from "../../src/headless/single-match.js";
import {SandboxMatchHost} from "../../src/presentation/sandbox-host.js";
import {healthPercent,resultRows} from "../../src/presentation/spectator.js";

const seed="0000000000000003";

test("spectator countdown holds authoritative simulation and transitions into combat",()=>{const host=new SandboxMatchHost(seed,{arena:"EXISTING",mobility:"PRODUCTION"});assert.equal(host.frame().spectatorStage,"PRE_MATCH");assert.equal(host.frame().current.tick,0);host.command("resume");assert.equal(host.frame().spectatorStage,"COUNTDOWN");assert.equal(host.frame().countdown,3);host.advance(60);assert.equal(host.frame().countdown,2);assert.equal(host.frame().current.tick,0);host.advance(120);assert.equal(host.frame().spectatorStage,"COMBAT");assert.equal(host.frame().current.tick,0);host.advance(1);assert.equal(host.frame().current.tick,1);});

test("presentation maps eight placeholder identities, chassis, health and authoritative statistics",()=>{const host=new SandboxMatchHost(seed);const snapshot=host.frame().current;assert.equal(snapshot.combatants.length,8);assert.equal(new Set(snapshot.combatants.map(c=>c.displayName)).size,8);assert.ok(snapshot.combatants.every(c=>["LIGHT","MEDIUM","HEAVY","ASSAULT"].includes(c.chassisClass)));assert.ok(snapshot.combatants.every(c=>healthPercent(c)===100));assert.ok(snapshot.combatants.every(c=>c.statistics.damageDealt===0&&c.statistics.kos===0));});

test("match end exposes winner, placements, elimination history and authoritative results without changing outcome",()=>{const host=new SandboxMatchHost(seed,{arena:"EXISTING",mobility:"PRODUCTION"});host.command("resume");while(host.authoritativeStateForTest().phase!==MatchPhase.FINISHED)host.advance(120);const frame=host.frame(),control=runHeadlessMatch(seed),rows=resultRows(frame.current);assert.equal(frame.spectatorStage,"RESULTS");assert.equal(frame.current.finish?.winnerId,control.winnerId);assert.equal(rows.length,8);assert.deepEqual(rows.map(r=>r.placement),[1,2,3,4,5,6,7,8]);assert.equal(frame.current.eliminations.length,7);assert.equal(hashEventStream(host.authoritativeStateForTest().events),control.eventHash);assert.equal(hashFinalState(host.authoritativeStateForTest()),control.finalStateHash);assert.equal(host.authoritativeStateForTest().rngDrawCount,control.rngDrawCount);});

test("same-seed restart returns to pre-match and preserves experimental selector",()=>{const host=new SandboxMatchHost(seed,{arena:"INNER",mobility:"EXPERIMENTAL"});host.command("resume");host.advance(300);host.command("restart");const frame=host.frame();assert.equal(frame.spectatorStage,"PRE_MATCH");assert.equal(frame.current.tick,0);assert.deepEqual(frame.configuration,{arena:"INNER",mobility:"EXPERIMENTAL"});assert.equal(frame.current.arena.obstacles.length,10);assert.deepEqual(frame.current.arena.spawns[2]!.position,{x:0,y:24});});
