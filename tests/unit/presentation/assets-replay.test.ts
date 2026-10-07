import assert from "node:assert/strict";
import {join} from "node:path";
import test from "node:test";
import {loadAssetManifest,validateAssetSet} from "../../../src/presentation/assets.js";
import {directionForFacing} from "../../../src/presentation/sprite-direction.js";
import {deserializeReplay,serializeReplay} from "../../../src/presentation/replay.js";
import {SandboxMatchHost} from "../../../src/presentation/sandbox-host.js";
import {MatchPhase} from "../../../src/domain/match.js";
import {runHeadlessMatch} from "../../../src/headless/single-match.js";
import {finalizeHeadlessMatchResult} from "../../../src/headless/single-match.js";

test("eight-direction mapping uses explicit half-open boundaries and wraps",()=>{const p=Math.PI;assert.equal(directionForFacing(0),"e");assert.equal(directionForFacing(p/4),"ne");assert.equal(directionForFacing(p/2),"n");assert.equal(directionForFacing(3*p/4),"nw");assert.equal(directionForFacing(p),"w");assert.equal(directionForFacing(-3*p/4),"sw");assert.equal(directionForFacing(-p/2),"s");assert.equal(directionForFacing(-p/4),"se");assert.equal(directionForFacing(p/8-1e-12),"e");assert.equal(directionForFacing(p/8),"ne");assert.equal(directionForFacing(-p),"w");assert.equal(directionForFacing(p*3),"w");});

test("asset validation distinguishes complete partial and missing sets with stable anchor",()=>{const root=join(process.cwd(),"assets"),manifest=loadAssetManifest(join(root,"mechs/manifest.json")),light=manifest.assets.find(x=>x.chassisId==="light")!,medium=manifest.assets.find(x=>x.chassisId==="medium")!;assert.equal(validateAssetSet(root,light).status,"COMPLETE");assert.equal(validateAssetSet(root,medium).status,"MISSING");const partial={...light,id:"partial",files:{n:light.files.n!}};assert.equal(validateAssetSet(root,partial).status,"PARTIAL");assert.deepEqual(light.anchor,{x:.5,y:.5});});

test("render replay round trips deterministically and preserves presentation frames",()=>{const host=new SandboxMatchHost("0000000000000004");host.command("resume");while(host.authoritativeStateForTest().phase!==MatchPhase.FINISHED)host.advance(1);const replay=host.exportReplay(),text=serializeReplay(replay),decoded=deserializeReplay(text);assert.equal(decoded.streamHash,replay.streamHash);assert.deepEqual(decoded.frames,replay.frames);assert.equal(serializeReplay(decoded),text);assert.deepEqual(decoded.frames.at(-1)!.snapshot.finish,replay.metadata.result);});

test("capture is authoritative non-interference and replay playback has no gameplay output",()=>{const seed="0000000000000004",host=new SandboxMatchHost(seed);host.command("resume");while(host.authoritativeStateForTest().phase!==MatchPhase.FINISHED)host.advance(1);const observed=finalizeHeadlessMatchResult(host.authoritativeStateForTest()),control=runHeadlessMatch(seed);assert.equal(observed.eventHash,control.eventHash);assert.equal(observed.finalStateHash,control.finalStateHash);assert.equal(observed.telemetryHash,control.telemetryHash);assert.equal(observed.rngDrawCount,control.rngDrawCount);const replay=host.exportReplay(),player=new SandboxMatchHost();player.loadReplay(replay);const before=player.authoritativeStateForTest().rngDrawCount;player.command("end");assert.deepEqual(player.frame().current,replay.frames.at(-1)!.snapshot);assert.equal(player.authoritativeStateForTest().rngDrawCount,before);player.command("restart");assert.equal(player.frame().current.tick,replay.metadata.startTick);});

test("replay version and stream integrity are validated",()=>{const host=new SandboxMatchHost(),text=serializeReplay(host.exportReplay()),parsed=JSON.parse(text);parsed.formatVersion="render-replay-v2";assert.throws(()=>deserializeReplay(JSON.stringify(parsed)),/Unsupported replay format/);const tampered=JSON.parse(text);tampered.frames[0].snapshot.tick=99;assert.throws(()=>deserializeReplay(JSON.stringify(tampered)),/hash mismatch/);});
