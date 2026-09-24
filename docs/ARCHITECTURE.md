# Architecture

This document describes the implemented architecture through Stage 5C. Planned AI systems are identified explicitly and are not presented as existing behavior.

## Dependency direction

The intended dependency flow is:

```text
content ──> domain
arena ────> domain, content, core deterministic helpers, events
combat ───> domain, content, events
events ───> domain, core canonical/hash helpers
core ─────> domain, content, arena, events
tests ────> public or focused module interfaces
```

`domain` is the lowest-level schema layer. `content` supplies data. `core` owns match orchestration. `arena` implements spatial rules. `combat` owns pure range/accuracy/heat rules and thermal stepping. `events` exports immutable facts.

Forbidden dependencies include:

- Simulation to renderer, camera, audio, streaming, website, account, purchase, popularity, prediction, or bounty state.
- Generic AI to platform/user identity.
- Content files to combat algorithms.
- Future telemetry/reporting back into authoritative state mutation.
- Equipment base types to weapon-only fields.

## Mutable state ownership

`MatchState` is the authoritative mutable aggregate. `initializeMatch` constructs normalized combatants, assigns spawns, initializes lifecycle fields, and stores RNG state/draw count. `stepMatch` advances ticks and orchestrates implemented phases. Arena/content definitions are treated as configuration snapshots.

Events are not mutable views of state. `emitEvent` structured-clones payloads, deeply freezes payload and envelope, assigns the current tick and deterministic sequence, and appends the immutable result.

## Implemented module responsibilities

### Content

`src/content` defines provisional chassis, weapons/range profiles, benchmark builds/groups, movement, accuracy and heat configuration, match timing, arena content, versions, and the standard eight-combatant configuration. Validation prohibits missing references, duplicate IDs, capacity violations, invalid weapon-group membership, and non-eight-combatant standard matches.

### Domain

`src/domain` defines branded IDs and state/schema shapes for arena, spawn, chassis, equipment, weapon specialization, groups, combatants, navigation, heat, AI foundation, attacks/projectiles, telemetry foundation, match snapshots, versions, events, and replay manifests. Several shapes are extension points only; a type's existence does not mean its behavior is implemented.

### Core

`src/core` owns seed normalization/RNG, canonical JSON/SHA-256, configuration normalization, match IDs, initialization, lifecycle transitions, tick stepping, stable ordering, snapshots, replay manifests, time conversion, and content/configuration validation.

### Arena

`src/arena` owns pure geometry, arena normalization/hash/validation, LOS, radius-aware position/segment validation, visibility-graph pathfinding, turning, kinematic movement, local avoidance, symmetric separation, and blocked recovery.

### Events

`src/events` owns immutable event construction and canonical newline-delimited event-stream bytes/hashes. It has no renderer-specific payloads.

### Combat

`src/combat` owns range/accuracy/heat calculations plus firing evaluation, intent gathering, commit, attack creation, projectile advancement, and hit/miss resolution. Evaluation consumes no RNG; committed attacks consume launch rolls.

Firing requests supply attacker, target, and group; no target-selection AI exists. All accepted intents are gathered from the same pre-commit state, with deterministic cumulative heat reservation, then committed by stable combatant/group/weapon ordering. Every physical weapon retains its own `readyTick`; a group may fire only its currently eligible members.

The provisional diagnostic mapping is Medium Laser and Heavy Energy as instant attacks, Autocannon at 60 world units/second, SRM at 36, and LRM at 24. SRM launches six independently rolled missiles and LRM ten. Projectile travel uses `ceil(distance / speed * tickRate)` with a one-tick minimum. Outcomes are rolled at launch and never rerolled. Resolution emits hit/miss, removes armor then structure, and records destruction at zero structure.

## Fixed-timestep lifecycle

The provisional tick rate is 60 Hz. Timing is expressed as integer ticks. Seconds-based content is converted once by `secondsToTicks`; repeated schedules advance from a prior scheduled tick rather than accumulated floating elapsed time.

Implemented lifecycle:

1. `INITIALIZING` at tick zero.
2. First step enters `DEPLOYMENT`.
3. At the configured deployment duration, all eight combatants enter `ACTIVE` on the same tick in stable ID order.
4. `ACTIVE` enters `ESCALATION` at the configured tick. The environmental-heat hook is active, but its provisional rates remain zero pending approved tuning.
5. A combat match reaches `FINISHED` after all due attacks leave one survivor or zero survivors; an otherwise unfinished synthetic match reaches `FINISHED` at hard timeout.

## Update ordering

The approved complete order is retained in `APPROVED_FUTURE_TICK_PHASES`. Through Stage 5C the actual step performs:

1. Increment tick and apply lifecycle transitions.
2. Activate combatants when deployment completes.
3. Apply escalation transition when due.
4. Build movement proposals from the common state.
5. Apply static constraints, local avoidance, symmetric separation, speed clamping, movement commit, and navigation progress/recovery.
6. Apply fixed-tick cooling and environmental heat, update hysteretic heat state, and emit `HEAT_STATE_CHANGED` only on transition.
7. Evaluate supplied scripted firing requests and gather immutable intents before mutation.
8. Commit intents by combatant, group, and weapon ID; apply cooldown/heat and consume launch RNG.
9. Advance projectiles and resolve every due attack from stored outcomes, applying damage in stable attack order.
10. Record destruction, final-blow KO credit, actual-damage contribution, simultaneous groups, and provisional unique placement.
11. After all due attacks, determine combat victory or zero-survivor finish.
12. Apply hard-timeout finalization only if combat did not already finish.

Perception, tactical AI, and full telemetry sampling remain unimplemented extension points.

## Spatial initialization and LOS

The normalized arena definition is validated before match construction. Arena and spawn IDs are stable. A seeded Fisher-Yates shuffle assigns eight normalized combatants to eight fixed spawns, consuming seven RNG draws. Position and inward facing are copied into combatant state and immutable `SPAWN_ASSIGNED` events.

LOS is direct center-to-center segment intersection against static rectangles. Edge and corner tangency block. Source/target points outside the arena or inside/on obstacles are rejected. Live combatants do not block LOS.

## Movement and navigation

Movement objectives are supplied externally through `setMovementObjective`; no tactical objective generator exists. Invalid goals are rejected as `UNREACHABLE` and produce `PATHFINDING_FAILED`.

If a radius-clear direct segment exists, the path is the objective only. Otherwise, a shared topology is generated from stable obstacle IDs and radius-expanded obstacle corners. Deterministic A* uses geometric distance and orders candidates by total cost, accumulated cost, then stable node ID. No RNG is consumed.

Facing is continuous and normalized to the half-open `[-pi, pi)` interval. Turning follows the shortest signed angular difference and is limited per tick. Translation follows current facing and begins only within a configurable heading threshold. There is no strafing, acceleration, momentum, friction, or rigid-body impulse model.

Every proposed segment and endpoint is checked against radius-expanded static geometry. This independently protects against tunneling even if a planned path is stale.

## Collision and blocked recovery

All active placed combatants participate in a common proposal pass sorted by stable ID. Nearby movers receive bounded deterministic left-side avoidance. Overlapping proposed circles receive accumulated symmetric pair corrections; the result is statically revalidated and speed-clamped. Exact co-location uses a stable fallback direction. Contact has no damage.

Navigation tracks objective, path, waypoint index, status, progress, retries, and diagnostics. Insufficient progress is counted in ticks. At the provisional 45-tick threshold, the unit replans deterministically. Failed routes hold safely and retry after the configured interval. There is no teleporting or random escape direction.

## Event and replay boundaries

Implemented events include lifecycle, spawn/activation, movement/pathfinding, heat transitions, group firing, projectile launch, attack hit/miss, armor/structure damage, destruction, escalation, and match finish.

Replay manifests contain version identities, seed, tick rate, normalized combatants, complete arena content/hash, content/rules hashes, and optional expected event/final-state hashes and diagnostics. Presentation state is excluded. The rules hash includes authoritative movement, accuracy, and heat configuration; weapon range profiles are covered by the content hash.

## Future extension points

The architecture preserves extension points for AI target memory and full telemetry. Attacks/projectiles, heat, weapon instances/groups, simultaneous elimination metadata, and placement are implemented.

Not implemented:

- Balanced perception, targeting, commitment, threat override, and tactical positioning
- Telemetry aggregation and outlier detection
- Headless batch execution and reports
- Renderer and replay viewer
- Livestream/platform integration or product systems
