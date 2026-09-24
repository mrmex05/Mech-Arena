import assert from "node:assert/strict";
import test from "node:test";
import { BUILD_DEFINITIONS } from "../../src/content/builds.js";
import { CHASSIS_DEFINITIONS } from "../../src/content/chassis.js";
import { instantiateBuild } from "../../src/content/standard-benchmark.js";
import { canonicalSha256 } from "../../src/core/hashes.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { asId } from "../../src/domain/ids.js";
import { BODY_TO_DIAGONAL_LOADOUT, STAGE9B_BODY_IDS, STAGE9B_LOADOUT_IDS, createStage9bDuelConfiguration, createStage9bSpecimen, runStage9bCell, runStage9bDuel, specimenId, stage9bHash, stage9bRunEvidence } from "../../src/experiments/stage9b-factorial.js";
import { generateDuelSeedSeries, runStage9aDuelMatches, STAGE9A_DUEL_PAIRS } from "../../src/experiments/stage9a-combat-analysis.js";

test("all sixteen body-loadout specimens construct without mutating source content",()=>{const chassisBefore=canonicalSha256(CHASSIS_DEFINITIONS),buildsBefore=canonicalSha256(BUILD_DEFINITIONS);for(const body of STAGE9B_BODY_IDS)for(const loadout of STAGE9B_LOADOUT_IDS){const specimen=createStage9bSpecimen(asId<"CombatantId">("combatant-01"),body,loadout);assert.equal(specimen.chassis.id,body);assert.equal(specimen.buildDefinitionId,specimenId(body,loadout));}assert.equal(canonicalSha256(CHASSIS_DEFINITIONS),chassisBefore);assert.equal(canonicalSha256(BUILD_DEFINITIONS),buildsBefore);});

test("four diagonal specimens reproduce source mechanical properties",()=>{for(const body of STAGE9B_BODY_IDS){const loadout=BODY_TO_DIAGONAL_LOADOUT[body],id=asId<"CombatantId">("combatant-01"),source=instantiateBuild(id,BUILD_DEFINITIONS.find(x=>x.id===loadout)!),specimen=createStage9bSpecimen(id,body,loadout);assert.deepEqual(specimen.chassis,source.chassis);assert.deepEqual(specimen.equipment,source.equipment);assert.deepEqual(specimen.weaponGroups,source.weaponGroups);}});

test("production validation rejects an overloaded hybrid while diagnostic duel opts in",()=>{const config=createStage9bDuelConfiguration("0000000000000000",{bodyId:"light",loadoutId:"assault-brawler"},"assault",true);assert.throws(()=>initializeMatch(config,2,8),/equipment capacity/);assert.doesNotThrow(()=>initializeMatch(config,2,8,true));});

test("spawn reversal is explicit and capability data does not depend on specimen label",()=>{const seed="000000009b000005",a=createStage9bDuelConfiguration(seed,{bodyId:"medium",loadoutId:"heavy-fire-support"},"light",true),b=createStage9bDuelConfiguration(seed,{bodyId:"medium",loadoutId:"heavy-fire-support"},"light",false);assert.equal(a.combatants[0]!.buildDefinitionId,specimenId("medium","heavy-fire-support"));assert.equal(b.combatants[1]!.buildDefinitionId,specimenId("medium","heavy-fire-support"));const focalA=a.combatants[0]!,focalB=b.combatants[1]!;assert.deepEqual(focalA.chassis,focalB.chassis);assert.deepEqual(focalA.equipment.map(x=>x.definition),focalB.equipment.map(x=>x.definition));});

test("representative factorial batch and analysis evidence repeat without extra RNG",()=>{const a=runStage9bCell("light","assault-brawler",1),b=runStage9bCell("light","assault-brawler",1);assert.equal(a.matches.length,24);assert.deepEqual(stage9bRunEvidence(a),stage9bRunEvidence(b));assert.equal(stage9bHash(stage9bRunEvidence(a)),stage9bHash(stage9bRunEvidence(b)));assert.deepEqual(a.matches.map(x=>x.rngDrawCount),b.matches.map(x=>x.rngDrawCount));});

test("diagonal diagnostic behavior matches equivalent source-build behavior",()=>{for(const body of STAGE9B_BODY_IDS){const loadout=BODY_TO_DIAGONAL_LOADOUT[body],seeds=generateDuelSeedSeries(`00000000${String(STAGE9B_BODY_IDS.indexOf(body)+1).padStart(8,"0")}`,1,STAGE9A_DUEL_PAIRS[0]),diagnostic=runStage9bDuel(seeds[0]!,{bodyId:body,loadoutId:loadout},body,true),source=runStage9aDuelMatches([loadout,loadout],seeds)[0]!;assert.equal(diagnostic.finishReason,source.finishReason);assert.equal(diagnostic.durationTicks,source.durationTicks);assert.equal(diagnostic.rngDrawCount,source.rngDrawCount);}});
