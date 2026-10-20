import assert from "node:assert/strict";
import test from "node:test";
import { hashEventStream } from "../../src/events/event-serialization.js";
import { hashFinalState } from "../../src/core/snapshots.js";
import { MatchPhase } from "../../src/domain/match.js";
import { runHeadlessMatch } from "../../src/headless/single-match.js";
import { runStage13cMatch, type Stage13cCell } from "../../src/experiments/stage13c-terrain-mobility.js";
import { SandboxMatchHost, type SandboxConfiguration } from "../../src/presentation/sandbox-host.js";

const seed = "0000000000000003";
const cells: readonly SandboxConfiguration[] = [
  { arena: "EXISTING", mobility: "PRODUCTION" },
  { arena: "EXPERIMENTAL", mobility: "PRODUCTION" },
  { arena: "EXISTING", mobility: "EXPERIMENTAL" },
  { arena: "EXPERIMENTAL", mobility: "EXPERIMENTAL" },
];

function finish(configuration: SandboxConfiguration, step = 1) {
  const host = new SandboxMatchHost(seed, configuration);
  host.command("resume");
  while (host.authoritativeStateForTest().phase !== MatchPhase.FINISHED) host.advance(step);
  const state = host.authoritativeStateForTest();
  return { host, eventHash: hashEventStream(state.events), finalStateHash: hashFinalState(state), rng: state.rngDrawCount };
}

test("all four Stage 13D configurations load through the copied presentation boundary", () => {
  for (const configuration of cells) {
    const host = new SandboxMatchHost(seed, configuration);
    const frame = host.frame();
    assert.deepEqual(frame.configuration, configuration);
    assert.equal(frame.current.combatants.length, 8);
    assert.equal(frame.current.arena.spawns.length, 8);
    assert.equal(frame.current.arena.obstacles.length, configuration.arena === "EXPERIMENTAL" ? 10 : 5);
  }
});

test("certified sandbox selection remains production-equivalent", () => {
  const observed = finish({ arena: "EXISTING", mobility: "PRODUCTION" });
  const control = runHeadlessMatch(seed);
  assert.equal(observed.eventHash, control.eventHash);
  assert.equal(observed.finalStateHash, control.finalStateHash);
  assert.equal(observed.rng, control.rngDrawCount);
});

test("sandbox experimental execution matches the Stage 13C authoritative harness", () => {
  const configuration = { arena: "EXPERIMENTAL", mobility: "EXPERIMENTAL" } as const;
  const observed = finish(configuration);
  const control = runStage13cMatch(seed, configuration as Stage13cCell).gameplay;
  assert.equal(observed.eventHash, control.eventHash);
  assert.equal(observed.finalStateHash, control.finalStateHash);
  assert.equal(observed.rng, control.rngDrawCount);
});

test("pause and playback chunk size do not alter authoritative experimental output", () => {
  const configuration = { arena: "EXPERIMENTAL", mobility: "EXPERIMENTAL" } as const;
  const ordinary = finish(configuration, 1);
  const accelerated = new SandboxMatchHost(seed, configuration);
  accelerated.command("speed", 4);
  accelerated.command("resume");
  accelerated.advance(120);
  accelerated.command("pause");
  const pausedTick = accelerated.frame().current.tick;
  accelerated.advance(120);
  assert.equal(accelerated.frame().current.tick, pausedTick);
  accelerated.command("resume");
  while (accelerated.authoritativeStateForTest().phase !== MatchPhase.FINISHED) accelerated.advance(120);
  assert.equal(hashEventStream(accelerated.authoritativeStateForTest().events), ordinary.eventHash);
  assert.equal(hashFinalState(accelerated.authoritativeStateForTest()), ordinary.finalStateHash);
  assert.equal(accelerated.authoritativeStateForTest().rngDrawCount, ordinary.rng);
});

test("experimental capture records configuration and playback has no authoritative output", () => {
  const configuration = { arena: "EXPERIMENTAL", mobility: "EXPERIMENTAL" } as const;
  const source = new SandboxMatchHost(seed, configuration);
  source.command("resume");
  for (let tick = 0; tick < 240; tick++) source.advance(1);
  const replay = source.exportReplay();
  assert.deepEqual(replay.metadata.sandboxConfiguration, configuration);
  assert.equal(replay.frames.at(-1)!.snapshot.arena.obstacles.length, 10);
  const player = new SandboxMatchHost();
  const before = player.authoritativeStateForTest().rngDrawCount;
  player.loadReplay(replay);
  player.command("end");
  assert.deepEqual(player.frame().current, replay.frames.at(-1)!.snapshot);
  assert.deepEqual(player.frame().configuration, configuration);
  assert.equal(player.authoritativeStateForTest().rngDrawCount, before);
});

test("movement debug fields are copied and cannot mutate authoritative state", () => {
  const host = new SandboxMatchHost(seed, { arena: "EXPERIMENTAL", mobility: "EXPERIMENTAL" });
  host.command("resume");
  host.advance(180);
  const before = hashFinalState(host.authoritativeStateForTest());
  const snapshot = host.frame().current;
  assert.ok(snapshot.combatants.some(combatant => combatant.currentSpeed > 0));
  assert.equal(snapshot.arena.spawns.length, 8);
  assert.equal(Object.isFrozen(snapshot.arena.spawns), true);
  assert.equal(hashFinalState(host.authoritativeStateForTest()), before);
});
