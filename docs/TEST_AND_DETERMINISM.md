# Test and Determinism Contract

This document records the implemented deterministic boundary and merge gate through Stage 5A.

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

The rules configuration hash covers authoritative movement/navigation, accuracy, and heat rules. Weapon range profiles participate in the content hash. Simulator, rules, and diagnostic-content versions identify Stage 5A.

## Golden regression policy

Golden hashes protect approved deterministic behavior. They may change only when an intentional, approved change affects authoritative inputs, update ordering, serialized events, or final state. A legitimate change report includes:

- Old and new hashes.
- Exact source of the change.
- Whether RNG draw counts changed and why.
- Confirmation that the result is expected under the version/replay contract.

Never regenerate hashes solely because a test fails.

## Current known fixtures

### Stage 5A no-combat synthetic match

- Seed: `0123456789abcdef`
- Spawn assignment by combatant order: `spawn-02`, `spawn-07`, `spawn-01`, `spawn-05`, `spawn-04`, `spawn-08`, `spawn-03`, `spawn-06`
- RNG draw count: `7`
- Event stream SHA-256: `414ec7668abf901034b2d18a07b64b27d6370d0b7e1fce32840c73076d008146`
- Final state SHA-256: `d29e796825d0cb41cd88cf10e48dd9d6f6a165eb866407ee511b3262ba7810d3`

### Stage 5A obstacle-detour movement regression

- Seed: `0123456789abcdef`
- Objective: isolated first combatant moves from `(-15, 0)` to `(15, 0)` for 600 ticks after activation.
- Deterministic path: `(-9.51, 7.51)`, `(9.51, 7.51)`, `(15, 0)`
- RNG draw count before/after movement: `7` / `7`
- Event stream SHA-256: `098610a8f3991e4203b4dc02197bee3eaf5b3328b065a7a41911a88bdcbbad75`
- Final state SHA-256: `3fc9410efa97d978ce21287d01ce687626c85605f40280701d83bfd214d71736`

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

Stage 5A adds coverage for all five range profiles, movement-penalty interpolation, structured accuracy/clamping, minimum-fire threshold, cooling, heat hysteresis, projected heat, thermal legality, environmental heat, and configuration identity. Cooldown, firing through LOS, missile resolution, armor overflow, destruction, in-flight attacks, placement, and winner validity remain future tests.
