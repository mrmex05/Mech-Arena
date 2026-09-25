import { distance } from "../arena/geometry.js";
import { maximumSpeed } from "../arena/movement.js";
import { TELEMETRY_CONFIG } from "../content/telemetry.js";
import type { CombatantState } from "../domain/combatant.js";
import type { MatchState } from "../domain/match.js";
import type { CombatantTelemetryFoundation, FinalCombatantTelemetry, FinalMatchTelemetry, OutlierFlag } from "../domain/telemetry.js";
import { canonicalSha256 } from "../core/hashes.js";
import type { ArmorFacing } from "../domain/armor.js";

function metric(match: MatchState, id: string): CombatantTelemetryFoundation {
  const value = match.telemetry.combatants.find((item) => item.combatantId === id);
  if (value === undefined) throw new Error(`Missing telemetry combatant ${id}`);
  return value;
}
function increment(record: Record<string, number>, key: string): void { record[key] = (record[key] ?? 0) + 1; }

export function accumulateTelemetryEvents(match: MatchState): void {
  for (let index = match.telemetry.eventCursor; index < match.events.length; index += 1) {
    const event = match.events[index]!; const p = event.payload as Record<string, any>;
    if (event.type === "WEAPON_GROUP_FIRED") { const t = metric(match, p.attackerId); t.volleys += 1; t.shots += p.weaponInstanceIds.length; t.heatGenerated += p.heatGenerated;
      for (const id of p.weaponInstanceIds as string[]) { const c = match.combatants.find((x) => x.id === p.attackerId)!; const d = c.configuration.equipment.find((x) => x.instanceId === id)?.definition as any; if ((d?.missileCount ?? 1) > 1) t.missileLaunches += d.missileCount; } }
    else if (event.type === "ATTACK_HIT" || event.type === "ATTACK_MISSED") { const t = metric(match, p.attackerId); t.potentialDamage += p.potentialDamage;
      event.type === "ATTACK_HIT" ? t.hits++ : t.misses++; if (event.type === "ATTACK_HIT" && p.facing !== undefined) { const facing=p.facing as ArmorFacing; t.outgoingHitsByFacing[facing]++; metric(match, p.targetId).incomingHitsByFacing[facing]++; } if (p.missileOrdinal !== undefined) event.type === "ATTACK_HIT" ? t.missileHits++ : t.missileMisses++; }
    else if (event.type === "ARMOR_DAMAGED" || event.type === "STRUCTURE_DAMAGED") { const a = metric(match, p.attackerId); const target = metric(match, p.targetId);
      const facing=p.facing as ArmorFacing; a.damageDealt += p.amountApplied; target.damageTaken += p.amountApplied; if (event.type === "ARMOR_DAMAGED") { a.armorDamageDealt += p.amountApplied; target.armorDamageByFacing[facing] += p.amountApplied; if (p.armorBefore > 0 && p.armorAfter === 0 && facing === "REAR") target.rearArmorDepletions++; } else { a.structureDamageDealt += p.amountApplied; target.structureDamageByFacing[facing] += p.amountApplied; if (!match.events.slice(0, index).some((prior) => prior.tick === event.tick && prior.type === "ARMOR_DAMAGED" && (prior.payload as any).attackId === p.attackId)) target.depletedArmorHitsByFacing[facing]++; } }
    else if (event.type === "MECH_DESTROYED") metric(match, p.combatantId).lethalFacing = p.lethalFacing;
    else if (event.type === "TARGET_SELECTED") { const t = metric(match, p.combatantId); t.targetSelections++; if (p.previousTargetId === undefined) t.targetAcquisitions++; else t.targetSwitches++;
      if (t.lastCommitmentStartTick !== undefined) { t.commitmentTicksTotal += event.tick - t.lastCommitmentStartTick; t.commitmentsCompleted++; } t.lastCommitmentStartTick = event.tick;
      if (p.reason === "IMMEDIATE_THREAT_OVERRIDE") t.threatOverrides++; }
    else if (event.type === "TARGET_LOST") { const t = metric(match, p.combatantId); t.targetLosses++; increment(t.targetLossReasons, p.reason);
      if (t.lastCommitmentStartTick !== undefined) { t.commitmentTicksTotal += event.tick - t.lastCommitmentStartTick; t.commitmentsCompleted++; delete t.lastCommitmentStartTick; } }
    else if (event.type === "SEARCH_STARTED") { const t = metric(match, p.combatantId); t.searchEpisodes++; p.enemyCount === 1 ? t.finalOpponentSearchEpisodes++ : t.multiEnemySearchEpisodes++; }
    else if (event.type === "SEARCH_OBJECTIVE_SELECTED") metric(match, p.combatantId).searchObjectivesSelected++;
    else if (event.type === "SEARCH_OBJECTIVE_REACHED") metric(match, p.combatantId).searchObjectivesReached++;
    else if (event.type === "SEARCH_ENDED") { const t = metric(match, p.combatantId); t.searchReacquisitions++; t.searchReacquisitionTicksTotal += p.durationTicks; t.searchReacquisitionDurations.push(p.durationTicks); }
    else if (event.type === "MOVEMENT_INTENT_CHANGED") { const t = metric(match, p.combatantId); t.movementIntentChanges++; if (p.path !== undefined) t.pathRequests++; }
    else if (event.type === "PATHFINDING_FAILED") { const t = metric(match, p.combatantId); t.pathFailures++; t.pathRequests++; if (match.combatants.find((x)=>x.id===p.combatantId)?.ai.search !== undefined)t.searchPathFailures++; }
  }
  match.telemetry.eventCursor = match.events.length;
}

function sampleCombatant(match: MatchState, combatant: CombatantState): void {
  const t = metric(match, combatant.id); if (combatant.lifecycle !== "ACTIVE" || combatant.position === undefined) return;
  t.sampleTicks++; t.heatSamples++; t.heatIntegral += combatant.heat.current; t.maximumHeat = Math.max(t.maximumHeat, combatant.heat.current); t.heatStateTicks[combatant.heat.state]++;
  const speed = Math.hypot(combatant.velocity?.x ?? 0, combatant.velocity?.y ?? 0); t.speedIntegral += speed; t.movementSamples++;
  if (speed < TELEMETRY_CONFIG.stationarySpeedThreshold) t.stationaryTicks++; if (speed >= maximumSpeed(combatant) * TELEMETRY_CONFIG.nearMaximumSpeedFraction) t.nearMaximumSpeedTicks++;
  if (t.previousPosition !== undefined) t.distanceTraveled += distance(t.previousPosition, combatant.position); t.previousPosition = { ...combatant.position };
  const memory = combatant.ai.targetMemories.find((item) => item.targetId === combatant.ai.currentTargetId);
  if (combatant.ai.currentTargetId === undefined) { t.noTargetTicks++; const enemies=match.combatants.filter((x)=>x.lifecycle==="ACTIVE"&&x.id!==combatant.id).length; if(enemies===1)t.noTargetFinalOpponentTicks++;else if(enemies>1)t.noTargetMultiEnemyTicks++; }
  if (combatant.ai.search !== undefined) t.searchTicks++;
  if (memory !== undefined) { const d = distance(combatant.position, memory.lastKnownPosition); t.targetDistanceIntegral += d; t.targetDistanceSamples++;
    const e = combatant.ai.engagementEnvelope; if (e !== undefined) d < e.preferredMinimum ? t.belowEnvelopeTicks++ : d > e.preferredMaximum ? t.aboveEnvelopeTicks++ : t.withinEnvelopeTicks++; }
  for (const diagnostic of combatant.ai.fireControlDiagnostics ?? []) if (diagnostic.tick === match.tick && diagnostic.decision === "HOLD") {
    increment(t.holdReasons, diagnostic.reason); if (diagnostic.withheldDueToHeat) t.heatWithheld++; }
  const n = combatant.navigation?.diagnostics; if (n !== undefined) { const old = t.lastNavigationDiagnostics;
    if (old !== undefined) { t.replans += Math.max(0, n.replans - old.replans); t.recoveryAttempts += Math.max(0, n.recoveryAttempts - old.recoveryAttempts); }
    t.lastNavigationDiagnostics = { blockedTicks: n.blockedTicks, replans: n.replans, pathFailures: n.pathFailures, recoveryAttempts: n.recoveryAttempts };
    if ((combatant.navigation?.consecutiveBlockedTicks ?? 0) > 0) { t.blockedTicks++; t.currentBlockedInterval++; t.longestBlockedInterval = Math.max(t.longestBlockedInterval, t.currentBlockedInterval); } else t.currentBlockedInterval = 0;
  } else t.currentBlockedInterval = 0;
  const targeting = match.combatants.filter((enemy) => enemy.lifecycle === "ACTIVE" && enemy.id !== combatant.id && enemy.ai.currentTargetId === combatant.id).length;
  targeting === 0 ? t.dogpileTicks.zero++ : targeting === 1 ? t.dogpileTicks.one++ : targeting === 2 ? t.dogpileTicks.two++ : t.dogpileTicks.threePlus++;
}

export function samplePostResolutionTelemetry(match: MatchState): void { accumulateTelemetryEvents(match); for (const combatant of match.combatants) sampleCombatant(match, combatant); }

export function finalizeTelemetry(match: MatchState): FinalMatchTelemetry {
  accumulateTelemetryEvents(match); const tickRate = match.configuration.rules.tickRate; const durationTicks = (match.finishedTick ?? match.tick) - (match.activeStartTick ?? 0);
  const combatants: FinalCombatantTelemetry[] = match.telemetry.combatants.map((t) => { const survivalTicks = (t.destructionTick ?? match.finishedTick ?? match.tick) - (t.activationTick ?? 0);
    const { previousPosition: _p, currentBlockedInterval: _b, lastCommitmentStartTick: _c, lastNavigationDiagnostics: _n, ...publicMetrics } = structuredClone(t);
    return { ...publicMetrics, survivalTicks, survivalSeconds: survivalTicks / tickRate, accuracy: t.hits + t.misses === 0 ? 0 : t.hits / (t.hits + t.misses),
      averageHeat: t.heatSamples === 0 ? 0 : t.heatIntegral / t.heatSamples, averageSpeed: t.movementSamples === 0 ? 0 : t.speedIntegral / t.movementSamples,
      stationaryPercent: t.sampleTicks === 0 ? 0 : t.stationaryTicks / t.sampleTicks, nearMaximumSpeedPercent: t.sampleTicks === 0 ? 0 : t.nearMaximumSpeedTicks / t.sampleTicks,
      ...(t.targetDistanceSamples === 0 ? {} : { averageTargetDistance: t.targetDistanceIntegral / t.targetDistanceSamples }),
      ...(t.commitmentsCompleted === 0 ? {} : { averageCommitmentTicks: t.commitmentTicksTotal / t.commitmentsCompleted }),
      ...(t.searchReacquisitions === 0 ? {} : { averageSearchReacquisitionTicks: t.searchReacquisitionTicksTotal / t.searchReacquisitions }),
      unresolvedSearchAtFinish: match.combatants.find((combatant)=>combatant.id===t.combatantId)?.ai.search !== undefined }; });
  const flags: OutlierFlag[] = []; const seconds = durationTicks / tickRate;
  if (seconds < 30) flags.push({ category: "UNDER_30_SECOND_MATCH", measuredValue: seconds, threshold: 30, context: "Match duration" });
  if (seconds > 120) flags.push({ category: "OVER_120_SECOND_MATCH", measuredValue: seconds, threshold: 120, context: "Match duration" });
  if (match.telemetry.hardTimeout) flags.push({ category: "HARD_TIMEOUT", measuredValue: seconds, context: "Hard timeout finish" });
  for (const t of combatants) { if (t.damageDealt === 0) flags.push({ category: "ZERO_DAMAGE", combatantId: t.combatantId, measuredValue: 0, context: "No actual durability damage" });
    if (t.targetAcquisitions === 0) flags.push({ category: "NEVER_ACQUIRED_TARGET", combatantId: t.combatantId, measuredValue: 0, context: "No initial target acquisition" });
    if (t.stationaryPercent > TELEMETRY_CONFIG.excessiveStationaryFraction) flags.push({ category: "EXCESSIVE_STATIONARY_TIME", combatantId: t.combatantId, measuredValue: t.stationaryPercent, threshold: TELEMETRY_CONFIG.excessiveStationaryFraction, context: "Stationary sample fraction" });
    const dogpile = t.sampleTicks === 0 ? 0 : t.dogpileTicks.threePlus / t.sampleTicks; if (dogpile > TELEMETRY_CONFIG.extremeDogpileFraction) flags.push({ category: "EXTREME_DOGPILE", combatantId: t.combatantId, measuredValue: dogpile, threshold: TELEMETRY_CONFIG.extremeDogpileFraction, context: "Targeted by 3+ enemies" });
    if (t.pathFailures > 0) flags.push({ category: "PATHFINDING_FAILURE", combatantId: t.combatantId, measuredValue: t.pathFailures, threshold: 0, context: "Pathfinding failure events" });
    if (t.hits + t.misses >= 10 && (t.accuracy < TELEMETRY_CONFIG.lowAccuracyThreshold || t.accuracy > TELEMETRY_CONFIG.highAccuracyThreshold)) flags.push({ category: "ACCURACY_ANOMALY", combatantId: t.combatantId, measuredValue: t.accuracy, context: "Resolved attack accuracy" }); }
  match.telemetry.outliers = flags;
  return Object.freeze({ schemaVersion: "telemetry-v4", matchId: match.id, seed: match.configuration.seedHex64, durationTicks, durationSeconds: seconds,
    escalationTriggered: match.telemetry.escalationTriggered, hardTimeout: match.telemetry.hardTimeout,
    ...(match.telemetry.finishReason === undefined ? {} : { finishReason: match.telemetry.finishReason }), ...(match.telemetry.winnerId === undefined ? {} : { winnerId: match.telemetry.winnerId }),
    combatants: Object.freeze(combatants), outliers: Object.freeze(flags) });
}

export function hashFinalTelemetry(telemetry: FinalMatchTelemetry): string { return canonicalSha256(telemetry); }
