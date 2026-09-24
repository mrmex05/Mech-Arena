import { createStandardMatchConfiguration } from "../content/standard-match.js";
import { initializeMatch } from "../core/initialize-match.js";
import { createReplayManifest } from "../core/replay-manifest.js";
import { hashFinalState } from "../core/snapshots.js";
import { stepMatch } from "../core/step-match.js";
import type { HeadlessMatchResult, WeaponMatchMetrics } from "../domain/batch.js";
import { MatchPhase, type MatchConfiguration, type MatchState } from "../domain/match.js";
import { hashEventStream } from "../events/event-serialization.js";
import { finalizeTelemetry, hashFinalTelemetry } from "../telemetry/accumulator.js";

export function finalizeHeadlessMatchResult(match: MatchState): HeadlessMatchResult {
  const telemetry = finalizeTelemetry(match); const weaponMap = new Map<string, WeaponMatchMetrics>();
  const get = (id: string) => { let value = weaponMap.get(id); if (value === undefined) { value = { weaponId: id, equippedInstances: 0, physicalShots: 0, resolvedAttacks: 0, hits: 0, misses: 0, potentialDamage: 0, actualDamage: 0, armorDamage: 0, structureDamage: 0, heatGenerated: 0, missileAttacks: 0, missileHits: 0, missileMisses: 0 }; weaponMap.set(id, value); } return value; };
  for (const c of match.combatants) for (const e of c.configuration.equipment) if (e.definition.kind === "weapon") get(e.definitionId).equippedInstances++;
  for (const event of match.events) { const p = event.payload as any;
    if (event.type === "WEAPON_GROUP_FIRED") { const c = match.combatants.find((x) => x.id === p.attackerId)!; for (const instance of p.weaponInstanceIds as string[]) { const e = c.configuration.equipment.find((x) => x.instanceId === instance)!; const w = get(e.definitionId); w.physicalShots++; w.heatGenerated += (e.definition as any).heat; } }
    if (event.type === "ATTACK_HIT" || event.type === "ATTACK_MISSED") { const c = match.combatants.find((x) => x.id === p.attackerId)!; const e = c.configuration.equipment.find((x) => x.instanceId === p.weaponInstanceId)!; const w = get(e.definitionId); w.resolvedAttacks++; w.potentialDamage += p.potentialDamage; event.type === "ATTACK_HIT" ? w.hits++ : w.misses++; if (p.missileOrdinal !== undefined) { w.missileAttacks++; event.type === "ATTACK_HIT" ? w.missileHits++ : w.missileMisses++; } }
    if (event.type === "ARMOR_DAMAGED" || event.type === "STRUCTURE_DAMAGED") { const c = match.combatants.find((x) => x.id === p.attackerId)!; const e = c.configuration.equipment.find((x) => x.instanceId === p.weaponInstanceId)!; const w = get(e.definitionId); w.actualDamage += p.amountApplied; event.type === "ARMOR_DAMAGED" ? w.armorDamage += p.amountApplied : w.structureDamage += p.amountApplied; }
  }
  const placements = match.combatants.map((c) => ({ combatantId: c.id, buildId: c.configuration.buildDefinitionId, spawnId: c.spawnId!, ...(c.placement === undefined ? {} : { placement: c.placement }), kos: c.kos }));
  const timeoutSurvivors = match.telemetry.finishReason === "HARD_TIMEOUT"
    ? match.combatants.filter((c) => c.lifecycle === "ACTIVE").map((c) => { const t = telemetry.combatants.find((x) => x.combatantId === c.id)!; return { combatantId: c.id, buildId: c.configuration.buildDefinitionId, spawnId: c.spawnId!, noTargetTicks: t.noTargetTicks, emptyMemory: c.ai.targetMemories.length === 0 }; })
    : [];
  return Object.freeze({ seed: match.configuration.seedHex64, finishReason: match.telemetry.finishReason!, durationTicks: telemetry.durationTicks, durationSeconds: telemetry.durationSeconds, ...(match.telemetry.winnerId === undefined ? {} : { winnerId: match.telemetry.winnerId }), survivorCount: match.combatants.filter((c) => c.lifecycle === "ACTIVE").length, placements: Object.freeze(placements), eventHash: hashEventStream(match.events), finalStateHash: hashFinalState(match), telemetryHash: hashFinalTelemetry(telemetry), rngDrawCount: match.rngDrawCount, telemetry, replayManifest: createReplayManifest(match), outliers: telemetry.outliers, weapons: Object.freeze([...weaponMap.values()].sort((a,b)=>a.weaponId.localeCompare(b.weaponId))), timeoutSurvivors: Object.freeze(timeoutSurvivors) });
}

export function runHeadlessMatch(seed: string, configuration?: MatchConfiguration): HeadlessMatchResult {
  const match = initializeMatch(configuration ?? createStandardMatchConfiguration(seed));
  while (match.phase !== MatchPhase.FINISHED) stepMatch(match, { fireControlMode: "BALANCED_AUTONOMOUS" });
  return finalizeHeadlessMatchResult(match);
}
