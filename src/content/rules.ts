import type { MatchRulesConfiguration } from "../domain/match.js";
import { BALANCED_AI_CONFIG } from "./balanced-ai.js";

export interface SecondsBasedRulesConfiguration {
  readonly tickRate: number;
  readonly deploymentDurationSeconds: number;
  readonly escalationAfterActiveSeconds: number;
  readonly hardTimeoutAfterActiveSeconds: number;
}

export const BASE_RULES_SECONDS: SecondsBasedRulesConfiguration = Object.freeze({
  tickRate: 60,
  deploymentDurationSeconds: 1,
  escalationAfterActiveSeconds: 120,
  hardTimeoutAfterActiveSeconds: 180,
});

export function createTickRules(
  secondsToTicks: (seconds: number, tickRate: number) => number,
): MatchRulesConfiguration {
  const tickRate = BASE_RULES_SECONDS.tickRate;
  return Object.freeze({
    tickRate,
    deploymentDurationTicks: secondsToTicks(
      BASE_RULES_SECONDS.deploymentDurationSeconds,
      tickRate,
    ),
    aiDecisionIntervalTicks: secondsToTicks(
      BALANCED_AI_CONFIG.decisionIntervalSeconds,
      tickRate,
    ),
    escalationAfterActiveTicks: secondsToTicks(
      BASE_RULES_SECONDS.escalationAfterActiveSeconds,
      tickRate,
    ),
    hardTimeoutAfterActiveTicks: secondsToTicks(
      BASE_RULES_SECONDS.hardTimeoutAfterActiveSeconds,
      tickRate,
    ),
  });
}
