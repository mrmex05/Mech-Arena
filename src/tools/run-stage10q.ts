import { writeFileSync } from "node:fs";
import { runStandardBatch } from "../headless/batch-runner.js";
import { STAGE10B_CONTROL_HASH } from "../experiments/stage10b-flanking.js";
import { runStage10q, stage10qHash, STAGE10Q_RADII, STAGE10Q_SCHEMA, type Stage10qResult } from "../experiments/stage10q-angular-demand.js";

const control = runStandardBatch({ count: 100, startSeed: "0000000000000000" });
if (control.deterministicHash !== STAGE10B_CONTROL_HASH) throw new Error("Production control changed");
const attackers = ["light", "medium", "assault"] as const;
const terrains = ["OPEN", "OBSTACLE_ADJACENT", "BOUNDARY_ADJACENT", "CONGESTION"] as const;
const flanks = ["CW", "CCW"] as const;
const rows: Stage10qResult[] = [];
let cell = 0;
for (const terrain of terrains) for (const radius of STAGE10Q_RADII) for (const flank of flanks) {
  const seed = (0x12000000n + BigInt(cell++)).toString(16).padStart(16, "0");
  for (const attackerCapability of attackers) rows.push(runStage10q({ seed, attackerCapability, terrain, flank, radius, reverseRatio: .4 }));
}
const average = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
function summary(results: Stage10qResult[]) {
  const included = results.filter(x => x.qualification.delivered);
  const front = included.reduce((s, x) => s + x.presentation.FRONT, 0), side = included.reduce((s, x) => s + x.presentation.LEFT + x.presentation.RIGHT, 0), rear = included.reduce((s, x) => s + x.presentation.REAR, 0), ticks = front + side + rear;
  return {
    requested: results.length, constructed: results.filter(x => x.qualification.routeConstructed).length, pathValid: results.filter(x => x.qualification.routePathValid).length,
    legacyValid: results.filter(x => x.qualification.legacyValid).length, challengeQualified: results.filter(x => x.qualification.challengeQualified).length, delivered: included.length,
    deliveryFailures: Object.fromEntries([...new Set(results.map(x => x.qualification.deliveryReason))].map(key => [key, results.filter(x => x.qualification.deliveryReason === key).length])), theoreticalDemand: average(results.map(x => x.theoretical.angularDemand)),
    realized: { mean: average(included.map(x => x.realized.mean)), median: average(included.map(x => x.realized.median)), p90: average(included.map(x => x.realized.p90)), p99UsefulMaximum: Math.max(0, ...included.map(x => x.realized.p99UsefulMaximum)), overCapabilityTicks: included.reduce((s, x) => s + x.realized.overCapabilityTicks, 0), longestOverCapability: Math.max(0, ...included.map(x => x.realized.longestOverCapability)) },
    presentation: { frontPercent: ticks ? front / ticks : 0, sidePercent: ticks ? side / ticks : 0, rearPercent: ticks ? rear / ticks : 0, errorMean: average(included.map(x => x.presentation.error.mean)), errorP95: average(included.map(x => x.presentation.error.p95)), errorMaximum: Math.max(0, ...included.map(x => x.presentation.error.maximum)) },
    exposure: { any: included.filter(x => x.exposure.any).length, atLeast15: included.reduce((s, x) => s + x.exposure.atLeast15, 0), atLeast30: included.reduce((s, x) => s + x.exposure.atLeast30, 0), atLeast60: included.reduce((s, x) => s + x.exposure.atLeast60, 0), longest: Math.max(0, ...included.map(x => x.exposure.longestNonFront)) },
    budget: { samples: included.reduce((s, x) => s + x.budget.samples, 0), rotationDominated: included.reduce((s, x) => s + x.budget.rotationDominatedTicks, 0), translationDominated: included.reduce((s, x) => s + x.budget.translationDominatedTicks, 0), split: included.reduce((s, x) => s + x.budget.splitTicks, 0), zeroTranslation: included.reduce((s, x) => s + x.budget.zeroTranslationTicks, 0), nearFullTranslation: included.reduce((s, x) => s + x.budget.nearFullTranslationTicks, 0), rotationOpportunity: included.reduce((s, x) => s + x.budget.rotationOpportunity, 0), rotationUsed: included.reduce((s, x) => s + x.budget.rotationUsed, 0), translationOpportunity: included.reduce((s, x) => s + x.budget.translationOpportunity, 0), translationUsed: included.reduce((s, x) => s + x.budget.translationUsed, 0), translationForfeited: included.reduce((s, x) => s + x.budget.translationForfeited, 0) },
    movement: { available: included.reduce((s, x) => s + x.movement.physicallyAvailableTranslation, 0), actual: included.reduce((s, x) => s + x.movement.actualTranslation, 0), forfeited: included.reduce((s, x) => s + x.movement.forfeitedTranslation, 0), net: average(included.map(x => x.movement.netDisplacement)), rejected: included.reduce((s, x) => s + x.movement.rejectedTicks, 0) },
    combat: { volleys: included.reduce((s, x) => s + x.exposureCombat.volleys, 0), attacks: included.reduce((s, x) => s + x.exposureCombat.attacks, 0), hits: included.reduce((s, x) => s + x.exposureCombat.hits, 0), armor: included.reduce((s, x) => s + x.exposureCombat.armorDamage, 0), structure: included.reduce((s, x) => s + x.exposureCombat.structureDamage, 0), destructions: included.reduce((s, x) => s + x.exposureCombat.destructions, 0) }
  };
}
const radii = STAGE10Q_RADII.map(radius => ({ radius, light: summary(rows.filter(x => x.spec.attackerCapability === "light" && x.spec.radius === radius)), medium: summary(rows.filter(x => x.spec.attackerCapability === "medium" && x.spec.radius === radius)), assault: summary(rows.filter(x => x.spec.attackerCapability === "assault" && x.spec.radius === radius)) }));
const terrain = terrains.map(name => ({ terrain: name, light: summary(rows.filter(x => x.spec.attackerCapability === "light" && x.spec.terrain === name)) }));
const byDemand = [...radii].sort((a, b) => a.light.theoreticalDemand - b.light.theoreticalDemand), first = (predicate: (x: typeof radii[number]) => boolean) => byDemand.find(predicate)?.radius ?? null;
const crossover = { any: first(x => x.light.exposure.any > 0), atLeast15: first(x => x.light.exposure.atLeast15 > 0), atLeast30: first(x => x.light.exposure.atLeast30 > 0), atLeast60: first(x => x.light.exposure.atLeast60 > 0), attack: first(x => x.light.combat.attacks > 0), hit: first(x => x.light.combat.hits > 0), damage: first(x => x.light.combat.armor + x.light.combat.structure > 0) };
const repeatSpecs = rows.filter(x => x.spec.attackerCapability === "light" && x.spec.terrain === "OPEN").slice(0, 4).map(x => x.spec), repeatA = repeatSpecs.map(runStage10q), repeatB = repeatSpecs.map(runStage10q), repeatHash = stage10qHash(repeatA);
if (repeatHash !== stage10qHash(repeatB)) throw new Error("Stage 10Q repeat mismatch");
const deterministic = { schemaVersion: STAGE10Q_SCHEMA, productionControlHash: control.deterministicHash, design: { runs: rows.length, attackers, terrains, radii: STAGE10Q_RADII, flanks, reverseRatio: .4, seedPolicy: "paired cell seeds from 0000000012000000" }, qualification: { minimumTicks: 60, minimumAngularTravel: Math.PI / 2, minimumMeanFraction: .5 }, primary: summary(rows.filter(x => x.spec.attackerCapability === "light")), radii, terrain, crossover, repeat: { hash: repeatHash, specs: repeatSpecs }, runs: rows };
const report = { analysisHash: stage10qHash(deterministic), deterministic };
writeFileSync("benchmarks/stage10q-angular-demand.json", JSON.stringify(report, null, 2) + "\n");
const format = (x: ReturnType<typeof summary>) => `delivered ${x.delivered}/${x.requested}; demand ${x.theoreticalDemand.toFixed(3)} rad/s; realized mean/P90/max-useful ${x.realized.mean.toFixed(3)}/${x.realized.p90.toFixed(3)}/${x.realized.p99UsefulMaximum.toFixed(3)}; FRONT/SIDE/REAR ${(100 * x.presentation.frontPercent).toFixed(1)}/${(100 * x.presentation.sidePercent).toFixed(1)}/${(100 * x.presentation.rearPercent).toFixed(1)}%; windows 15/30/60 ${x.exposure.atLeast15}/${x.exposure.atLeast30}/${x.exposure.atLeast60}; translation used/forfeited ${x.budget.translationUsed.toFixed(1)}/${x.budget.translationForfeited.toFixed(1)}; exposure attacks/hits/damage ${x.combat.attacks}/${x.combat.hits}/${(x.combat.armor + x.combat.structure).toFixed(1)}`;
const lines = ["Stage 10Q — Angular-Demand Threshold Experiment", `Analysis hash: ${report.analysisHash}`, `Production control: ${control.deterministicHash}`, `Representative repeat: ${repeatHash}`, `Runs: ${rows.length}`, "", "LIGHT VS ASSAULT — RADIUS LADDER", ...radii.map(x => `radius ${x.radius}: ${format(x.light)}`), "", "CONTROL MATCHUPS", ...radii.flatMap(x => [`radius ${x.radius} Medium: ${format(x.medium)}`, `radius ${x.radius} Assault: ${format(x.assault)}`]), "", "LIGHT TERRAIN", ...terrain.map(x => `${x.terrain}: ${format(x.light)}`), "", `Crossover radii (lowest demand first): ${JSON.stringify(crossover)}`, "Experimental only; invalid/undelivered cells are excluded from presentation conclusions.", ""];
writeFileSync("benchmarks/stage10q-angular-demand.txt", lines.join("\n"));
console.log(lines.join("\n"));
