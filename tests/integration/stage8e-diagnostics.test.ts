import assert from "node:assert/strict";
import test from "node:test";
import { aggregateStage8EDiagnostics, runStage8EDiagnosticMatch } from "../../src/diagnostics/stage8e-movement.js";
import { runHeadlessMatch } from "../../src/headless/single-match.js";

test("Stage 8E diagnostics are deterministic and observational", () => {
  const baseline = runHeadlessMatch("0000000000000000");
  const first = runStage8EDiagnosticMatch("0000000000000000");
  const second = runStage8EDiagnosticMatch("0000000000000000");
  assert.equal(first.gameplay.eventHash, baseline.eventHash);
  assert.equal(first.gameplay.finalStateHash, baseline.finalStateHash);
  assert.equal(first.gameplay.telemetryHash, baseline.telemetryHash);
  assert.equal(first.gameplay.rngDrawCount, baseline.rngDrawCount);
  assert.equal(first.rngDrawsAddedByDiagnostics, 0);
  assert.equal(first.diagnosticHash, second.diagnosticHash);
  assert.deepEqual(first.diagnostic, second.diagnostic);
});

test("Stage 8E interval attribution and normalized aggregation repeat", () => {
  const first = [runStage8EDiagnosticMatch("0000000000000000"), runStage8EDiagnosticMatch("0000000000000001")];
  const second = [runStage8EDiagnosticMatch("0000000000000000"), runStage8EDiagnosticMatch("0000000000000001")];
  const a = aggregateStage8EDiagnostics(first), b = aggregateStage8EDiagnostics(second);
  assert.equal(a.diagnosticHash, b.diagnosticHash);
  assert.deepEqual(a.deterministic, b.deterministic);
  assert.equal(a.deterministic.matchCount, 2);
  assert.ok(a.deterministic.overall.movementCommandedTicks > 0);
  assert.ok(a.deterministic.overall.blockedTicks > 0);
  assert.equal(a.deterministic.overall.blockedTicks,
    Object.values(a.deterministic.overall.causeTicks).reduce((sum, value) => sum + value, 0));
  assert.ok(a.deterministic.overall.blockedPer1000CommandedTicks >= 0);
  assert.ok(a.deterministic.intervals.every((item: any) => item.endTick >= item.startTick && item.durationTicks > 0));
});
