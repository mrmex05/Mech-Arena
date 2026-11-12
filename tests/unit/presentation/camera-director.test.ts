import assert from "node:assert/strict";
import test from "node:test";
import {CameraDirector,CAMERA_HOLD_TICKS} from "../../../src/presentation/camera-director.js";
import {SandboxMatchHost} from "../../../src/presentation/sandbox-host.js";
import type {RenderEvent,RenderSnapshot} from "../../../src/presentation/snapshot.js";

const source=new SandboxMatchHost("0000000000000003").frame().current;
const snapshot=(tick:number,finish?:RenderSnapshot["finish"]):RenderSnapshot=>({...source,tick,simulationSeconds:tick/source.tickRate,combatants:Object.freeze(source.combatants.map((c,i)=>({...c,lifecycle:"ACTIVE",position:{x:i*10-35,y:i%2?10:-10}}))),operationalCount:8,...(finish===undefined?{}:{finish})});
const event=(type:RenderEvent["type"],tick=10):RenderEvent=>({sequence:1,tick,type,sourceId:source.combatants[0]!.id,targetId:source.combatants[1]!.id});

test("director prioritizes elimination and frames attacker with target",()=>{const d=new CameraDirector(),view=d.direct(snapshot(10),[event("FIRE"),{...event("DESTROYED"),sequence:2}]);assert.equal(view.reason,"ELIMINATION");assert.deepEqual(view.focusIds,[source.combatants[0]!.id,source.combatants[1]!.id]);assert.equal(view.panX,30);assert.equal(view.panY,0);});

test("event framing holds for a bounded interval then returns to active cluster",()=>{const d=new CameraDirector();d.direct(snapshot(10),[event("ARMOR_DAMAGE")]);assert.equal(d.direct(snapshot(10+CAMERA_HOLD_TICKS),[]).reason,"DAMAGE");assert.equal(d.direct(snapshot(11+CAMERA_HOLD_TICKS),[]).reason,"ACTIVE_CLUSTER");});

test("manual override disables automation until explicitly re-enabled",()=>{const d=new CameraDirector();d.manualOverride();assert.equal(d.isEnabled(),false);d.setEnabled(true);assert.equal(d.isEnabled(),true);assert.equal(d.direct(snapshot(20),[]).reason,"ACTIVE_CLUSTER");});

test("backward replay seek clears held event focus",()=>{const d=new CameraDirector();d.direct(snapshot(300),[event("DESTROYED",300)]);assert.equal(d.direct(snapshot(100),[]).reason,"ACTIVE_CLUSTER");});

test("match end frames the authoritative winner regardless of held event",()=>{const d=new CameraDirector(),winner=source.combatants[7]!.id;d.direct(snapshot(20),[event("ARMOR_DAMAGE")]);const view=d.direct(snapshot(21,{reason:"COMBAT_VICTORY",winnerId:winner}),[]);assert.equal(view.reason,"WINNER");assert.deepEqual(view.focusIds,[winner]);});
