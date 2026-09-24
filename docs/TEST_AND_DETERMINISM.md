# Test and Determinism Contract

This document records the implemented deterministic boundary and merge gate through Stage 5B.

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

The rules hash covers movement/navigation, accuracy, and heat. Weapon range, cooldown, heat, damage, attack mode, projectile speed, and missile count participate in content identity. Simulator/content identify Stage 5B; events use `mech-events-v2`.

## Golden regression policy

Golden hashes protect approved deterministic behavior. They may change only when an intentional, approved change affects authoritative inputs, update ordering, serialized events, or final state. A legitimate change report includes:

- Old and new hashes.
- Exact source of the change.
- Whether RNG draw counts changed and why.
- Confirmation that the result is expected under the version/replay contract.

Never regenerate hashes solely because a test fails.

## Current known fixtures

### Stage 5B no-combat synthetic match

- Seed: `0123456789abcdef`
- Spawn assignment by combatant order: `spawn-02`, `spawn-07`, `spawn-01`, `spawn-05`, `spawn-04`, `spawn-08`, `spawn-03`, `spawn-06`
- RNG draw count: `7`
- Event stream SHA-256: `f221f3c77241956dbd74bd4ef86e2d83ac1fc05c6333d2ec3da9e0d1281e47a1`
- Final state SHA-256: `d5b4df42bdb0c4d8b9b47c614bf9f224cf385a437a9bcf46f75930147ab2d4ac`

### Stage 5B obstacle-detour movement regression

- Seed: `0123456789abcdef`
- Objective: isolated first combatant moves from `(-15, 0)` to `(15, 0)` for 600 ticks after activation.
- Deterministic path: `(-9.51, 7.51)`, `(9.51, 7.51)`, `(15, 0)`
- RNG draw count before/after movement: `7` / `7`
- Event stream SHA-256: `ad42b4000e57de4ce78d5da10dc629cb09f293385fffcbfbe4865900503eb6fd`
- Final state SHA-256: `5e60340098e6c5e5678c2d75e24e3285ddaeaec4328023e3d2af2d45ad16e96a`

### Stage 5B scripted firing fixtures

- Direct seed `0123456789abcdef`: draws `7` to `8`; event `727637bc46e1f177d9703780c3ab5b13bc8efb483c695ec134c7f2a00141a72c`; final `1d26ec17f23eef7b3521d48ff7f48350b0ed8c53e1985d4dc217f5373771a8e9`.
- SRM partial seed `0000000000000003`: draws `7` to `13`; event `fcae9ed970e40dc20edcc2d375bc8932f80a81d7a5e87d5b4af04414a991bd1a`; final `ae0ce59586c998c746551512834fbb2d3bea2f65920aecc5178e82f2da2825df`.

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

Stage 5A covers range/accuracy/heat. Stage 5B adds readiness, independent cooldowns, rejection diagnostics, gather-before-commit exchanges, launch RNG accounting, travel timing, shooter-independence after launch, partial missile masks, no-damage boundaries, and scripted-fire golden fixtures. Armor overflow, destruction, placement, and winner validity remain future tests.
