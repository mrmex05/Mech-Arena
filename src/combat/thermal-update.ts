import { compareIds } from "../domain/ids.js";
import type { HeatStateChangedPayload } from "../domain/event.js";
import { MatchPhase, type MatchState } from "../domain/match.js";
import { emitEvent } from "../events/event-emitter.js";
import { HEAT_RULES } from "../content/combat-rules.js";
import { applyThermalTick, environmentalHeatPerTick } from "./heat.js";

export function stepThermal(match: MatchState): void {
  if (match.phase !== MatchPhase.ACTIVE && match.phase !== MatchPhase.ESCALATION) return;
  const escalationTicks = match.phase === MatchPhase.ESCALATION && match.escalationStartTick !== undefined
    ? match.tick - match.escalationStartTick
    : 0;
  const environmentalHeat = match.phase === MatchPhase.ESCALATION
    ? environmentalHeatPerTick(HEAT_RULES.environmental, escalationTicks, match.configuration.rules.tickRate)
    : 0;
  const ordered = [...match.combatants].sort((left, right) => compareIds(left.id, right.id));
  for (const combatant of ordered) {
    if (combatant.lifecycle !== "ACTIVE") continue;
    const result = applyThermalTick({
      heat: combatant.heat,
      thresholds: HEAT_RULES.thresholds,
      environmentalHeat,
      tickRate: match.configuration.rules.tickRate,
    });
    combatant.heat.current = result.nextHeat;
    combatant.heat.state = result.nextState;
    if (result.nextState !== result.previousState) {
      emitEvent<HeatStateChangedPayload>(match, "HEAT_STATE_CHANGED", {
        combatantId: combatant.id,
        from: result.previousState,
        to: result.nextState,
        currentHeat: result.nextHeat,
        heatCapacity: combatant.heat.capacity,
      });
    }
  }
}
