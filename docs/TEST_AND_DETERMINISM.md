# Test and Determinism Contract

This document records the implemented deterministic boundary and merge gate through Stage 5C.

## Compatibility contract

Given the same simulator/rules version, compatible Node runtime major, arena version/content, normalized combatant configuration, relevant content/rules identity, seed, and authoritative inputs, the simulator must reproduce the same canonical gameplay event stream and final state.

The current contract targets Node.js major 24 and IEEE-754 number behavior within that declared compatibility boundary. It does not claim universal cross-runtime bit identity. Fixed-point arithmetic is not justified at this stage.

## RNG

- Algorithm: project-owned `xoshiro128**`, identity `xoshiro128ss-v1`.
- Seed expansion: project-owned SplitMix64 into four unsigned 32-bit state words.
- Seed syntax: exactly 16 hexadecimal characters, normalized to lowercase.
- State: four nonzero-as-a-set 32-bit words plus an exact draw count.
- API: `nextUint32`, half-open `nextFloat01`, unbiased bounded integer, choose index, deterministic Fisher-Yates shuffle, snapshot/restore.
- Every draw receives a diagnostic purpose string.
- Authoritative source must not call `Math.random()`.
- Movement, pathfinding, avoidance, separation, and blocked recovery consume zero RNG.
- Firing evaluation, cooldown/LOS/range/heat checks, travel, and resolution consume zero RNG. Each committed direct shot consumes one launch roll; each missile consumes one in weapon-instance then ordinal order, including 0%/100% chances.

Spawn assignment is currently the only normal match RNG consumer. Shuffling eight spawns consumes seven draws.

## Time and ordering

Gameplay uses integer ticks, provisionally 60 per second. No gameplay decision depends on wall-clock time. Stable IDs order combatants, obstacles, nodes, events, and normalized configuration where required. A* explicitly breaks ties by total cost, path cost, then stable node ID.

Events use immutable copied payloads and monotonically increasing sequence numbers within a match. Canonical event serialization is one canonical JSON object per line in event order with a trailing newline for nonempty streams.

## Canonical serialization and hashing

Canonical JSON:

- Sorts object keys lexicographically.
- Preserves array order.
- Normalizes negative zero through JSON number encoding.
- Rejects undefined, bigint, functions, symbols, non-finite numbers, sparse arrays, circular structures, dates/classes, and other non-plain objects.

SHA-256 hashes canonical arena content, event streams, and final snapshots. Match IDs derive from the normalized match configuration hash.

## Replay manifests

`mech-replay-v1` separates:

- Version identities.
- Deterministic inputs: seed, tick rate, normalized combatants, full arena, arena hash, rules hash, content hash.
- Expected verification: event hash, final-state hash, event count, RNG draw count.
- Optional diagnostics for finished matches.

Presentation state is never included.

The rules hash covers movement/navigation, accuracy, and heat. Weapon range, cooldown, heat, damage, attack mode, projectile speed, and missile count participate in content identity. Simulator identity is Stage 5C, content remains Stage 5B, and events use `mech-events-v3`.

## Golden regression policy

Golden hashes protect approved deterministic behavior. They may change only when an intentional, approved change affects authoritative inputs, update ordering, serialized events, or final state. A legitimate change report includes:

- Old and new hashes.
- Exact source of the change.
- Whether RNG draw counts changed and why.
- Confirmation that the result is expected under the version/replay contract.

Never regenerate hashes solely because a test fails.

## Current known fixtures

### Stage 5C no-combat synthetic match

- Seed: `0123456789abcdef`
- Spawn assignment by combatant order: `spawn-02`, `spawn-07`, `spawn-01`, `spawn-05`, `spawn-04`, `spawn-08`, `spawn-03`, `spawn-06`
- RNG draw count: `7`
- Event stream SHA-256: `0c58d447544f45314bf1361f118312bfbceebc01c4676108e50c80775fa06adb`
- Final state SHA-256: `69593495be87aa94a001f5c706c28b4a72635208b1f955c635cf0fc9b9c64e15`

### Stage 5C obstacle-detour movement regression

- Seed: `0123456789abcdef`
- Objective: isolated first combatant moves from `(-15, 0)` to `(15, 0)` for 600 ticks after activation.
- Deterministic path: `(-9.51, 7.51)`, `(9.51, 7.51)`, `(15, 0)`
- RNG draw count before/after movement: `7` / `7`
- Event stream SHA-256: `d3f47f93cdc3d742e3d09a4f8cd4461f457a21333340ffba6f3503a5cb62add3`
- Final state SHA-256: `b5f15159cd67c63f450249c3a9a873a5decd72befea01f5612b892914e68aebd`

### Stage 5C scripted firing fixtures

- Direct seed `0123456789abcdef`: draws `7` to `8`; event `e16fed532fc8b113522c475e9004bd8455869139b40d0379f55cd37357b5550e`; final `62b22206b30d2feb9da62d858c1039824e4be2b28ac5fb113fe51d68c4b5d64d`.
- SRM partial seed `0000000000000003`: draws `7` to `13`; event `9b80f0c0c5e58952844b6fa5c769d78f26b4ca09c664721f1b0f700b66329627`; final `ad6b65a165fd334f69f6f1ff573686754fc55d17c53bb3b890de11c0fc65126b`.

## Required merge gate

Run from the repository root:

```text
npm run typecheck
npm test
npm run test:determinism
npm run test:math-random
npm run build
```

Before merge, also verify the working diff, dependency files, expected RNG draw count, relevant golden hashes, and absence of wall-clock gameplay dependencies.

## Current test coverage

The suite covers configuration/content validation, equipment generality, RNG vectors and draw accounting, canonical JSON, fixed-tick conversion, state transitions and simultaneous activation, immutable events, arena/obstacle/spawn validation, LOS edge behavior, seeded spatial initialization, geometry, turning, direct and obstructed paths, radius-dependent clearance, continuous movement, boundary/static constraints, two- and multi-mech separation, head-on progress, invalid objectives, tick-based blocked recovery, repeated movement hashes, and the source-level `Math.random()` prohibition.

Stage 5A covers range/accuracy/heat. Stage 5B adds readiness, independent cooldowns, rejection diagnostics, gather-before-commit exchanges, launch RNG accounting, travel timing, shooter-independence after launch, partial missile masks, and scripted-fire fixtures. Stage 5C adds armor overflow, fractional damage, overkill accounting, destruction/inertness, KO credit, same-tick groups, placement, mutual destruction, zero-survivor finish, timeout precedence, and a completed scripted eight-mech fixture. Stage 5C consumes no RNG beyond Stage 5B launch rolls.

The Stage 5C scripted eight-mech fixture uses seed `0000000000000008`, finishes at tick 1520 with `combatant-08` winning, consumes 21 total RNG draws (seven spawn plus fourteen launch rolls), and verifies event hash `22d244ecea30e52c93677cbaa85dc2734a4918e4e67bf01952073951a57573d9` and final-state hash `beb3e0824322cddac4d3de57fbdcb6dac62ec1868797972107ddb5567087d3dd`.
