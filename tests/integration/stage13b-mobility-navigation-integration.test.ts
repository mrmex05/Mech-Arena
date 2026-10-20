import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
import test from "node:test";
import {stepMovement} from "../../src/arena/movement.js";
import {createStandardMatchConfiguration} from "../../src/content/standard-match.js";
import {initializeMatch} from "../../src/core/initialize-match.js";
import {stepMatch,stepMatchWithMovement} from "../../src/core/step-match.js";
import {MatchPhase} from "../../src/domain/match.js";
import {finalizeHeadlessMatchResult} from "../../src/headless/single-match.js";
import {runStandardBatch} from "../../src/headless/batch-runner.js";
import {runStage13bMatch,runStage13bRouteFixture,type Stage13bRouteName} from "../../src/experiments/stage13b-mobility-navigation.js";

const classes=["LIGHT","MEDIUM","HEAVY","ASSAULT"] as const;
const routes:readonly Stage13bRouteName[]=["STRAIGHT","RIGHT_ANGLE","REVERSAL","CENTRAL_DETOUR","NARROW_PASSAGE","BOUNDARY_APPROACH","OBSTACLE_RECOVERY","CLOSE_ANGULAR"];

function runViaInjectedProduction(seed:string){const match=initializeMatch(createStandardMatchConfiguration(seed));while(match.phase!==MatchPhase.FINISHED)stepMatchWithMovement(match,{fireControlMode:"BALANCED_AUTONOMOUS"},stepMovement);return finalizeHeadlessMatchResult(match);}

test("production step and injected production movement are exactly equivalent",()=>{const seed="0000000000000003",direct=initializeMatch(createStandardMatchConfiguration(seed));while(direct.phase!==MatchPhase.FINISHED)stepMatch(direct,{fireControlMode:"BALANCED_AUTONOMOUS"});const a=finalizeHeadlessMatchResult(direct),b=runViaInjectedProduction(seed);assert.equal(a.eventHash,b.eventHash);assert.equal(a.finalStateHash,b.finalStateHash);assert.equal(a.telemetryHash,b.telemetryHash);assert.equal(a.rngDrawCount,b.rngDrawCount);});
test("all copied route intents complete deterministically for all chassis",()=>{for(const route of routes)for(const chassisClass of classes){const a=runStage13bRouteFixture(route,chassisClass),b=runStage13bRouteFixture(route,chassisClass);assert.ok(a.pathConstructed,`${route} ${chassisClass}`);assert.ok(a.completed,`${route} ${chassisClass}`);assert.equal(a.trajectoryHash,b.trajectoryHash);assert.ok(a.maximumAuthority<=1+1e-9);assert.equal(a.overshoot,0);}});
test("right-angle corners stop, turn, and resume without being physical blockage",()=>{for(const chassisClass of classes){const r=runStage13bRouteFixture("RIGHT_ANGLE",chassisClass);assert.ok(r.rotationOnlyTicks>0);assert.ok(r.stopTurnEpisodes>0);assert.equal(r.blockedTicks,0);assert.equal(r.replans,0);}});
test("radius-aware narrow passage and Stage 8 clearance detour complete",()=>{for(const chassisClass of classes){assert.ok(runStage13bRouteFixture("NARROW_PASSAGE",chassisClass).completed);const detour=runStage13bRouteFixture("CENTRAL_DETOUR",chassisClass);assert.ok(detour.completed);assert.equal(detour.blockedTicks,0);}});
test("genuine obstacle rejection clears speed and deterministic recovery replans once",()=>{for(const chassisClass of classes){const r=runStage13bRouteFixture("OBSTACLE_RECOVERY",chassisClass);assert.equal(r.blockedTicks,1);assert.equal(r.replans,1);assert.ok(r.recoverySuccess);}});
test("closed-loop experimental matches finish without collision or authority violations",()=>{for(const seed of ["0000000000000000","0000000000000001","0000000000000002"]){const a=runStage13bMatch(seed,"EXPERIMENTAL_MOBILITY"),b=runStage13bMatch(seed,"EXPERIMENTAL_MOBILITY");assert.equal(a.diagnosticHash,b.diagnosticHash);assert.notEqual(a.gameplay.finishReason,"HARD_TIMEOUT");assert.equal(a.metrics.collisionViolations,0);assert.ok(a.metrics.maximumAuthority<=1+1e-9);assert.equal(a.gameplay.rngDrawCount,b.gameplay.rngDrawCount);}});
test("experiment remains opt-in and authoritative production cannot import Stage 13B",()=>{const files:string[]=[];const walk=(dir:string)=>{for(const entry of readdirSync(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory()){if(path.endsWith(join("src","experiments"))||path.endsWith(join("src","tools")))continue;walk(path);}else if(path.endsWith(".ts"))files.push(path);}};walk("src");const imports=files.filter(path=>readFileSync(path,"utf8").includes("stage13b-mobility-navigation"));assert.deepEqual(imports,[join("src","presentation","sandbox-host.ts")]);assert.equal(runStandardBatch({count:100,startSeed:"0000000000000000"}).deterministicHash,"c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf");});
