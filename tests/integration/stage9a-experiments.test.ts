import assert from "node:assert/strict";
import test from "node:test";
import { createStandardMatchConfiguration } from "../../src/content/standard-match.js";
import { canonicalSha256 } from "../../src/core/hashes.js";
import { initializeMatch } from "../../src/core/initialize-match.js";
import { STAGE9A_DUEL_PAIRS, createStage9aConfiguration, deterministicMatchEvidence, generateDuelSeedSeries, runStage9aDuelMatches, runStage9aMatches, stage9aAnalysisHash, summarizeCombatants, summarizeWeapons } from "../../src/experiments/stage9a-combat-analysis.js";

test("mirror and duel experiment configurations are deterministic production match inputs", () => {
  const mirrorA=createStage9aConfiguration("0000000000000000",Array(8).fill("light-skirmisher"));
  const mirrorB=createStage9aConfiguration("0000000000000000",Array(8).fill("light-skirmisher"));
  assert.equal(canonicalSha256(mirrorA),canonicalSha256(mirrorB));
  assert.equal(mirrorA.combatants.length,8);
  const duel=createStage9aConfiguration("0000000000000000",["light-skirmisher","assault-brawler"],STAGE9A_DUEL_PAIRS[0]);
  assert.equal(duel.combatants.length,2); assert.deepEqual(duel.arena.spawns.map(x=>x.id),["spawn-01","spawn-04"]);
  assert.doesNotThrow(()=>initializeMatch(duel,2,2));
});

test("spawn swapping and experimental aggregation repeat without analysis RNG", () => {
  const seeds=generateDuelSeedSeries("0000000010000000",2,STAGE9A_DUEL_PAIRS[1]);
  const left=runStage9aDuelMatches(["light-skirmisher","assault-brawler"],seeds);
  const right=runStage9aDuelMatches(["assault-brawler","light-skirmisher"],seeds);
  const repeated=runStage9aDuelMatches(["light-skirmisher","assault-brawler"],seeds);
  assert.deepEqual(deterministicMatchEvidence(left),deterministicMatchEvidence(repeated));
  assert.equal(stage9aAnalysisHash(summarizeCombatants(left,t=>t.buildId)),stage9aAnalysisHash(summarizeCombatants(repeated,t=>t.buildId)));
  assert.deepEqual(left.map(x=>x.rngDrawCount),repeated.map(x=>x.rngDrawCount));
  assert.notEqual(canonicalSha256(left[0]!.replayManifest.deterministicInputs.combatants),canonicalSha256(right[0]!.replayManifest.deterministicInputs.combatants));
});

test("weapon analysis distinguishes physical launches from missile attacks and normalizes opportunity", () => {
  const matches=runStage9aMatches(Array(8).fill("assault-brawler"),2,"0000000020000000");
  const weapons=summarizeWeapons(matches); const srm=weapons.find((x:any)=>x.weaponId==="srm-launcher");
  assert.ok(srm); assert.ok(srm.missileAttacks>=srm.physicalShots); assert.equal(srm.resolvedAttacks,srm.hits+srm.misses);
  const builds=summarizeCombatants(matches,t=>t.buildId); assert.ok(builds[0]!.damagePerLiveSecond>=0); assert.ok(builds[0]!.shotsPerLiveMinute>=0);
});

test("standard production configuration remains independent of experiment construction", () => {
  const before=createStandardMatchConfiguration("0000000000000000"); createStage9aConfiguration("0000000000000000",Array(8).fill("heavy-fire-support")); const after=createStandardMatchConfiguration("0000000000000000"); assert.deepEqual(after,before);
});
