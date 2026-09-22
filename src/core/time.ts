export function secondsToTicks(seconds: number, tickRate: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new Error("Seconds must be finite and non-negative");
  }
  if (!Number.isSafeInteger(tickRate) || tickRate <= 0) {
    throw new Error("Tick rate must be a positive safe integer");
  }
  const ticks = Math.round(seconds * tickRate);
  if (seconds > 0 && ticks < 1) {
    throw new Error("Positive durations must convert to at least one tick");
  }
  return ticks;
}

export function advanceScheduledTick(
  previousScheduledTick: number,
  intervalTicks: number,
): number {
  if (!Number.isSafeInteger(previousScheduledTick) || previousScheduledTick < 0) {
    throw new Error("Scheduled tick must be a non-negative safe integer");
  }
  if (!Number.isSafeInteger(intervalTicks) || intervalTicks <= 0) {
    throw new Error("Interval must be a positive safe integer");
  }
  return previousScheduledTick + intervalTicks;
}
