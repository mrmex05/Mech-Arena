import assert from "node:assert/strict";
import test from "node:test";
import { arenaDepth, cameraRelativeSpriteDirection, normalizeCameraYaw, projectArenaPoint, sortedDepthIds, type Arena25DCamera } from "../../../src/presentation/arena-2-5d.js";
import { SandboxMatchHost } from "../../../src/presentation/sandbox-host.js";

const viewport={width:1200,height:800,arenaWidth:120,arenaHeight:90};
const camera:Arena25DCamera={yawRadians:0,tiltRadians:Math.PI/6,zoom:1,panX:0,panY:0};

test("2.5D coordinate mapping is deterministic and cosmetic height projects upward",()=>{
  const center=projectArenaPoint(viewport,camera,0,0),east=projectArenaPoint(viewport,camera,10,0),north=projectArenaPoint(viewport,camera,0,10),raised=projectArenaPoint(viewport,camera,0,0,5);
  assert.equal(center.x,viewport.width/2);
  assert.ok(east.x>center.x);
  assert.ok(north.y<center.y);
  assert.ok(raised.y<center.y);
  assert.ok(Math.abs(center.depth)<1e-12);
});

test("camera-relative sprite selection covers rotation and wraparound without changing world facing",()=>{
  const facing=Math.PI/2;
  assert.deepEqual([0,1,2,3,4,5,6,7].map(i=>cameraRelativeSpriteDirection(i*Math.PI/4,0)),["e","ne","n","nw","w","sw","s","se"]);
  assert.equal(cameraRelativeSpriteDirection(facing,0),"n");
  assert.equal(cameraRelativeSpriteDirection(facing,Math.PI/2),"e");
  assert.equal(cameraRelativeSpriteDirection(-Math.PI,0),"w");
  assert.equal(cameraRelativeSpriteDirection(Math.PI*3,0),"w");
  assert.equal(facing,Math.PI/2);
});

test("2D and 2.5D views consume the same replay snapshot identity without mutation",()=>{
  const snapshot=new SandboxMatchHost("0000000000000004").frame().current,before=JSON.stringify(snapshot);
  for(const combatant of snapshot.combatants){projectArenaPoint({...viewport,arenaWidth:snapshot.arena.width,arenaHeight:snapshot.arena.height},camera,combatant.position.x,combatant.position.y);cameraRelativeSpriteDirection(combatant.facingRadians,camera.yawRadians);}
  assert.equal(JSON.stringify(snapshot),before);
  assert.equal(snapshot.schemaVersion,"render-snapshot-v1");
});

test("depth ordering is stable from far to near and changes with spectator orbit",()=>{
  const items=[{id:"north",x:0,y:20},{id:"south",x:0,y:-20},{id:"center-a",x:0,y:0},{id:"center-b",x:0,y:0}];
  assert.deepEqual(sortedDepthIds(items,camera),["north","center-a","center-b","south"]);
  const reversed={...camera,yawRadians:Math.PI};
  assert.deepEqual(sortedDepthIds(items,reversed),["south","center-a","center-b","north"]);
  assert.ok(arenaDepth(0,-20,camera)>arenaDepth(0,20,camera));
});

test("camera yaw normalization remains within the canonical wrapped interval",()=>{
  assert.equal(normalizeCameraYaw(0),0);
  assert.ok(Math.abs(normalizeCameraYaw(Math.PI*2))<1e-12);
  assert.ok(normalizeCameraYaw(Math.PI*3)<0 || Math.abs(normalizeCameraYaw(Math.PI*3)+Math.PI)<1e-12);
});
