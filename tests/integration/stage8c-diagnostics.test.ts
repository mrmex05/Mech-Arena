import test from "node:test";
import assert from "node:assert/strict";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { stepMovement, setMovementObjective } from "../../src/arena/movement.js";
import { investigateSeed } from "../../src/diagnostics/stage8c-investigation.js";

test("Stage 8C observation reproduces timeout without gameplay or RNG interference",()=>{const r=investigateSeed("00000000000001b5",["combatant-07","combatant-08"]);assert.equal(r.finishReason,"HARD_TIMEOUT");assert.equal(r.eventHash,"43fa5cf6a6c9f526fa45f064c219b793001dced5b5be2315653235f05c32cf65");assert.equal(r.finalStateHash,"9f1646c8a106a8682c5cf0a6840e486b4b65e45e94a1c75c8270f8e52a9b9031");assert.equal(r.telemetryHash,"2d96ac43a82c5abe5fa0c4a44d5f462ff00cb73b490b89ee8e9447902a0d182e");assert.equal(r.rngDrawCount,349);assert.ok(r.combatants.every((c:any)=>c.blockedBy.STATIC_GEOMETRY>8000&&c.separationProximityTicks===0&&c.repeatedSameRouteReplans>=200));});

test("one-mech production movement reproduces corner-clearance blockage",()=>{const match=initializeMatch(createStandardMatchConfiguration("00000000000001b5")),c=match.combatants.find(x=>x.id==="combatant-07")!;for(const other of match.combatants)if(other!==c)other.lifecycle="DESTROYED";match.phase="ACTIVE" as any;c.lifecycle="ACTIVE";c.position={x:-33.28014689372639,y:22.408579107719586};c.facingRadians=-Math.PI/2;const draws=match.rngDrawCount;assert.equal(setMovementObjective(match,c.id,{x:-34,y:-38}),true);const initial={...c.position};for(let i=0;i<46;i++){match.tick++;stepMovement(match);}assert.deepEqual(c.position,initial);assert.equal(c.navigation?.diagnostics.replans,1);assert.equal(c.navigation?.diagnostics.pathFailures,0);assert.equal(match.rngDrawCount,draws);});
