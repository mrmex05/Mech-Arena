import { writeFileSync } from "node:fs";
import { runStandardBatch } from "../headless/batch-runner.js";
import { ARMOR_FACINGS } from "../domain/armor.js";
import { STAGE10B_CONTROL_HASH } from "../experiments/stage10b-flanking.js";
import { STAGE10I_POLICY, STAGE10I_SCHEMA, runStage10i, stage10iHash, type Stage10iResult } from "../experiments/stage10i-facing-tactics.js";

const control = runStandardBatch({ count: 100, startSeed: "0000000000000000" });
if (control.deterministicHash !== STAGE10B_CONTROL_HASH) throw new Error("Production control changed");
const matchups = [["light", "assault"], ["light", "light"], ["assault", "assault"], ["medium", "assault"], ["light", "medium"]] as const;
const terrains = ["OPEN", "OBSTACLE_ADJACENT", "BOUNDARY_ADJACENT", "CONGESTION"] as const;
const ratios = [0, 0.25, 0.4, 0.5] as const;
const flanks = ["CW", "CCW"] as const;
const results: Stage10iResult[] = []; let ordinal = 0;
for (const [firstCapability, secondCapability] of matchups) for (const terrain of terrains) for (const reverseRatio of ratios) for (const flank of flanks) {
  const seed = (0x10100000n + BigInt(ordinal++)).toString(16).padStart(16, "0");
  results.push(runStage10i({ seed, firstCapability, secondCapability, reverseRatio, terrain, flank }));
}
const sumFace = (rows: readonly Stage10iResult[], actor: 0 | 1, key: "facingTicks" | "incomingAttacks" | "incomingHits" | "incomingArmorDamage" | "incomingStructureDamage") => Object.fromEntries(ARMOR_FACINGS.map(f => [f, rows.reduce((s, r) => s + r.combatants[actor]![key][f], 0)]));
const summarize = (rows: readonly Stage10iResult[]) => ({
  runs: rows.length,
  counterplay: Object.fromEntries(["ATTACKER_WINS_ANGLE", "DEFENDER_DENIES_ANGLE", "TERRAIN_DENIES_ROUTE", "ATTACKER_ABANDONS", "DEFENDER_LOSES_PRESENTATION", "AMBIGUOUS"].map(k => [k, rows.filter(r => r.counterplay === k).length])),
  first: actorSummary(rows, 0), second: actorSummary(rows, 1),
});
function actorSummary(rows: readonly Stage10iResult[], actor: 0 | 1) {
  const ds = rows.map(r => r.combatants[actor]!); return {
    modeTicks: Object.fromEntries(["ENGAGE_FRONTALLY", "ANGULAR_ATTACK", "FACING_DEFENSE", "RECOVER_REASSESS"].map(m => [m, ds.reduce((s, d) => s + d.modeTicks[m as keyof typeof d.modeTicks], 0)])),
    decisions: ds.reduce((s, d) => s + d.decisions, 0), transitions: ds.reduce((s, d) => s + d.transitions, 0), angularAttempts: ds.reduce((s, d) => s + d.angularAttempts, 0),
    routesConstructed: ds.reduce((s, d) => s + d.routesConstructed, 0), routesCompleted: ds.reduce((s, d) => s + d.routesCompleted, 0), routesRegenerated: ds.reduce((s, d) => s + d.routesRegenerated, 0), routeFailures: ds.reduce((s, d) => s + d.routeFailures, 0),
    reverseTicks: ds.reduce((s, d) => s + d.reverseTicks, 0), reverseDistance: ds.reduce((s, d) => s + d.reverseDistance, 0), reverseRejected: ds.reduce((s, d) => s + d.reverseRejected, 0), travel: ds.reduce((s, d) => s + d.travel, 0),
    longestSide: Math.max(...ds.map(d => d.longestSide)), longestRear: Math.max(...ds.map(d => d.longestRear)), facingTicks: sumFace(rows, actor, "facingTicks"), incomingAttacks: sumFace(rows, actor, "incomingAttacks"), incomingHits: sumFace(rows, actor, "incomingHits"), incomingArmorDamage: sumFace(rows, actor, "incomingArmorDamage"), incomingStructureDamage: sumFace(rows, actor, "incomingStructureDamage"),
    shotsByMode: Object.fromEntries(["ENGAGE_FRONTALLY", "ANGULAR_ATTACK", "FACING_DEFENSE", "RECOVER_REASSESS"].map(m => [m, ds.reduce((s, d) => s + d.shotsByMode[m as keyof typeof d.shotsByMode], 0)])),
    damageByMode: Object.fromEntries(["ENGAGE_FRONTALLY", "ANGULAR_ATTACK", "FACING_DEFENSE", "RECOVER_REASSESS"].map(m => [m, ds.reduce((s, d) => s + d.damageByMode[m as keyof typeof d.damageByMode], 0)])),
    heatIntegral: ds.reduce((s, d) => s + d.heatIntegral, 0),
  };
}
const deterministic = { schemaVersion: STAGE10I_SCHEMA, productionControlHash: control.deterministicHash, policy: STAGE10I_POLICY, design: { runs: results.length, matchups, terrains, ratios, flanks, experimentalOptIn: true, informationBoundary: ["own position/facing/capability/directional armor/heat/weapons", "currently perceived target position/facing", "public arena geometry"], excludedInformation: ["enemy armor health", "enemy hidden state", "chassis/build names", "combatant/spawn IDs"] }, overall: summarize(results), matchups: matchups.map(([a, b]) => ({ matchup: `${a}-vs-${b}`, summary: summarize(results.filter(r => r.spec.firstCapability === a && r.spec.secondCapability === b)) })), terrains: terrains.map(terrain => ({ terrain, summary: summarize(results.filter(r => r.spec.terrain === terrain)) })), ratios: ratios.map(ratio => ({ ratio, summary: summarize(results.filter(r => r.spec.reverseRatio === ratio)) })) };
const representativeSpecs = [results.find(r => r.spec.firstCapability === "light" && r.spec.secondCapability === "assault" && r.spec.terrain === "OPEN" && r.spec.reverseRatio === 0.4)!, results.find(r => r.counterplay === "DEFENDER_DENIES_ANGLE") ?? results[1]!, results.find(r => r.spec.terrain === "CONGESTION")!, results.find(r => r.spec.firstCapability === "assault" && r.spec.secondCapability === "assault")!].map(r => r.spec);
const repeatA = representativeSpecs.map(x=>runStage10i(x)), repeatB = representativeSpecs.map(x=>runStage10i(x)), repeatHash = stage10iHash(repeatA); if (repeatHash !== stage10iHash(repeatB)) throw new Error("Stage 10I repeat failed");
const payload = { ...deterministic, representativeRuns: repeatA, repeat: { hash: repeatHash, specs: representativeSpecs } }; const report = { analysisHash: stage10iHash(payload), deterministic: payload };
writeFileSync("benchmarks/stage10i-facing-tactics-analysis.json", `${JSON.stringify(report, null, 2)}\n`);
const lines = ["Stage 10I — Generic Facing-Aware Tactical Policy Experiment", `Analysis hash: ${report.analysisHash}`, `Production control: ${control.deterministicHash} (reproduced)`, `Runs: ${results.length}`, "", ...deterministic.matchups.map(x => `${x.matchup}: ${JSON.stringify(x.summary.counterplay)}; angular ${x.summary.first.angularAttempts}; defense ticks ${x.summary.second.modeTicks.FACING_DEFENSE}`), "", ...deterministic.terrains.map(x => `${x.terrain}: ${JSON.stringify(x.summary.counterplay)}; route failures ${x.summary.first.routeFailures}; regenerations ${x.summary.first.routesRegenerated}`), "", ...deterministic.ratios.map(x => `Reverse ${(x.ratio * 100).toFixed(0)}%: defender reverse distance ${x.summary.second.reverseDistance.toFixed(2)}; front ticks ${x.summary.second.facingTicks.FRONT}; rear ticks ${x.summary.second.facingTicks.REAR}`), "", `Repeat hash: ${repeatHash}`, "Experimental opt-in only; production Balanced AI, tuning, and identity are unchanged.", ""];
writeFileSync("benchmarks/stage10i-facing-tactics-analysis.txt", lines.join("\n")); console.log(lines.join("\n"));
