# Architecture

Stage 10B adds no production dependency. `experiments/stage10b-flanking` constructs explicitly diagnostic configurations and supplies objectives through the existing movement API; it observes events/state and uses the existing scripted firing boundary. Its controller, spawn geometry, durability control, and report schema remain outside production content/rules/replay identity.

Stage 10C follows the same boundary. `experiments/stage10c-orientation` varies only diagnostic defender objectives and turn-rate counterfactuals, then observes heading, velocity, attacker bearing, facing exposure, and combat events. No diagnostic field enters MatchState or replay identity.

Stage 10D deliberately keeps reverse translation inside `experiments/stage10d-reverse-movement`. It invokes production movement for the attacker and production thermal/combat/damage phases, while the experimental defender step uses shared turn-rate and clearance primitives. Moving this into production would require an explicit travel direction separate from chassis facing and corresponding event/replay/renderer review.

This document describes the implemented architecture through Stage 8D.

Stage 8B adds no gameplay architecture. `large-cohort.ts` is a reporting-only consumer of completed headless results. It creates a separate `stage8b-analysis-v1` canonical analysis hash, excluding wall-clock performance and leaving gameplay, telemetry, replay, and match identities unchanged.

Stage 8C likewise adds no gameplay architecture. `stage8c-investigation.ts` observes ordinary match state before/after production ticks and classifies rejected progress without feeding results back into simulation. Its trace identified a mismatch between visibility-graph corner routes and early waypoint-tolerance advancement; diagnostic data remains outside authoritative state and hashes.

Stage 8D corrects the mismatch inside the existing movement executor. Both proposal stopping and waypoint-index advancement consult the same radius-clear segment predicate from the actual position to the next waypoint. A blocked following segment retains the current non-final waypoint and drives closer to its exact clearance location; a clear following segment retains ordinary early advancement. No search-, arena-, or chassis-specific branch was added, and final objective arrival is unchanged.

Stage 8E remains outside gameplay architecture. `stage8e-movement.ts` copies pre/post-tick state and derives intervals, attribution, route identity, nearby-unit evidence, commanded exposure, displacement, and post-replan progress. It never registers with movement or AI, and its `stage8e-movement-diagnostic-v1` hash is separate from gameplay events, state, telemetry, replay, and match identity.

## Balanced search/reacquisition

After scheduled perception and targeting, an autonomous operational combatant with no selected target, no path-usable memory, and at least one living enemy enters search. `balanced-search.ts` selects validated arena spawn positions using stable spawn-ID order and a combatant-ID-derived starting cursor. It rejects the current position and invalid/unreachable points, retains a moving objective across ticks, advances only on arrival or unreachable state, and exits immediately after ordinary targeting legitimately reacquires. Search does not receive enemy positions and consumes no RNG. `MOVEMENT_INTENT_CHANGED` remains the movement command fact; sparse search lifecycle events support diagnostics.

## Balanced autonomous combat

On scheduled 15-tick decisions, targeting runs against the pre-movement perception snapshot, then positioning uses only the target memory's copied last-known position. The engagement envelope samples collective expected weapon DPS at one-world-unit intervals and selects the contiguous band around the earliest peak at or above 80% of peak utility. Generic APPROACH, RETREAT, and HOLD decisions delegate valid objectives to existing navigation.

Fire control runs every tick after movement and thermal processing. Groups are inspected in stable ID order, reserve heat cumulatively, and submit immutable intents through the Stage 5 pipeline. NORMAL uses 0.30; HOT interpolates 0.35 to 0.55; CRITICAL withholds heat-generating fire. Input mode is SCRIPTED, BALANCED_AUTONOMOUS, or NONE.

## Observational telemetry

`telemetry/accumulator.ts` consumes immutable events through a monotonically advancing cursor, then samples read-only combatant state after attack, damage, destruction, and victory resolution. Events own discrete facts; samples own integrals and duration buckets. Telemetry never calls gameplay decision APIs or RNG. `createMatchSnapshot` deliberately excludes telemetry, while finalized telemetry has its own canonical SHA-256 hash and `telemetry-v4` schema identity. Search telemetry records episodes, ticks, objectives, failures, reacquisitions, duration, and unresolved finish state; Stage 10A adds facing hit, damage, depletion, and lethal-facing evidence.

## Headless batches and reporting

`headless/single-match.ts` invokes the authoritative match loop without waiting. `batch-runner.ts` executes ordered seeds sequentially; no result affects a later match. Reporting consumes completed immutable evidence and never imports mutation-capable combat functions. Deterministic batch identity excludes `performance.now()` measurements. Telemetry v2 adds no-target ticks solely for stall analysis.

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

`src/ai` owns the single Balanced target policy. On scheduled pre-movement snapshots it refreshes direct LOS, copies visible position/velocity into memory, expires memory at the first tick `tick >= expiresTick`, scores reachable remembered candidates, and maintains commitment. It never mutates navigation or issues firing requests.

Firing requests supply attacker, target, and group; no target-selection AI exists. All accepted intents are gathered from the same pre-commit state, with deterministic cumulative heat reservation, then committed by stable combatant/group/weapon ordering. Every physical weapon retains its own `readyTick`; a group may fire only its currently eligible members.

The provisional diagnostic mapping is Medium Laser and Heavy Energy as instant attacks, Autocannon at 60 world units/second, SRM at 36, and LRM at 24. SRM launches six independently rolled missiles and LRM ten. Projectile travel uses `ceil(distance / speed * tickRate)` with a one-tick minimum. Outcomes are rolled at launch and never rerolled. Resolution emits hit/miss, removes armor then structure, and records destruction at zero structure.

### Balanced target selection

Perception observes operational enemies through authoritative center-to-center LOS on the scheduled pre-movement snapshot. Memory copies enemy ID, position, velocity, observation tick, and expiry tick; it never retains a live enemy reference. Memory lasts 120 ticks and `expiresTick` is the first invalid tick.

Candidate score is `accessibility × 0.45 + loadoutUtility × 0.35 + travelEfficiency × 0.20 + conditionalThreatBonus`. Accessibility is one for a radius-valid deterministic route and zero otherwise. Travel efficiency is `clamp(1 - routeLength / arenaDiagonal, 0, 1)`. Loadout utility is the ratio of current expected DPS to the installed weapons' ideal expected DPS: `sum(damage / cooldown × baseAccuracy × rangeEffectiveness) / sum(damage / cooldown × baseAccuracy)`. Missile expectation uses full-volley mathematical expectation and no RNG. Health, heat, chassis/build names, other AI targets, and dogpile state are excluded.

Commitment lasts 120 ticks. Afterwards an ordinary replacement must exceed the current score by 0.25. Stable ID-sorted top scores tied within `1e-9` consume one `target-score-tie` draw; a unique best consumes none. A directly perceived attacker within 20 units whose firing evidence is under 60 ticks old receives +0.35 and may override by a 0.35 urgency margin, followed by a 60-tick override cooldown. This evidence expires; it is not revenge aggro.

## Fixed-timestep lifecycle

The provisional tick rate is 60 Hz. Timing is expressed as integer ticks. Seconds-based content is converted once by `secondsToTicks`; repeated schedules advance from a prior scheduled tick rather than accumulated floating elapsed time.

Implemented lifecycle:

1. `INITIALIZING` at tick zero.
2. First step enters `DEPLOYMENT`.
3. At the configured deployment duration, all eight combatants enter `ACTIVE` on the same tick in stable ID order.
4. `ACTIVE` enters `ESCALATION` at the configured tick. The environmental-heat hook is active, but its provisional rates remain zero pending approved tuning.
5. A combat match reaches `FINISHED` after all due attacks leave one survivor or zero survivors; an otherwise unfinished synthetic match reaches `FINISHED` at hard timeout.

## Update ordering

The approved complete order is retained in `APPROVED_FUTURE_TICK_PHASES`. Through Stage 8D the actual step performs:

1. Increment tick and apply lifecycle transitions.
2. Activate combatants when deployment completes.
3. Apply escalation transition when due.
4. On the 15-tick schedule, refresh pre-movement perception and reevaluate targets; newly received attack evidence may trigger an immediate conservative reevaluation.
5. Update search or engagement positioning objectives from legitimate knowledge.
6. Apply static constraints, local avoidance, symmetric separation, speed clamping, movement commit, and navigation progress/recovery.
7. Apply fixed-tick cooling and environmental heat.
8. Process scripted or autonomous firing, attacks, damage, destruction, finish, telemetry sampling, then timeout as documented.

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

The diagnostic term “blocked tick” is therefore broader than physical collision rejection: it is a tick where distance to the active waypoint improves by less than the configured progress epsilon while movement remains requested. Stage 8E preserves that existing definition and separately attributes physical, waypoint, objective-change, nearby-unit, and turning evidence.

## Event and replay boundaries

Implemented events include lifecycle, spawn/activation, movement/pathfinding, heat transitions, group firing, projectile launch, attack hit/miss, armor/structure damage, destruction, escalation, and match finish.

Replay manifests contain version identities, seed, tick rate, normalized combatants, complete arena content/hash, content/rules hashes, and optional expected event/final-state hashes and diagnostics. Presentation state is excluded. The rules hash includes authoritative movement, accuracy, and heat configuration; weapon range profiles are covered by the content hash.

## Future extension points

### Non-authoritative experiment boundary

`src/experiments` may construct diagnostic match configurations and invoke the same initializer, fixed-tick stepper, AI, movement, combat, and telemetry used by production. Normal initialization still defaults to eight combatants and eight spawns; Stage 9A must opt into its diagnostic participant count explicitly. Reports and analysis hashes are outside replay and gameplay identity, consume no gameplay RNG, and cannot mutate completed results. The duel harness retains all eight Solaris public search points and selects seeds by observed deterministic spawn assignment rather than shrinking the search environment.

Stage 9B extends only this opt-in boundary. A specimen copies one authoritative chassis snapshot and one benchmark build's complete equipment/group snapshot. Production validation still enforces equipment capacity; only Stage 9B may explicitly permit an over-capacity diagnostic hybrid, preserving the body's original capacity value because capacity has no runtime combat effect. Generic AI sees capabilities and equipment, never specimen labels.

Stage 9C reuses that explicit diagnostic boundary and clones only `chassis.armor` and `chassis.structure` from another production chassis. The configuration receives a separate diagnostic content identity and never mutates source content. Final armor, structure, and overkill are read after authoritative resolution solely for analysis and remain outside gameplay snapshots and telemetry schemas.

Stage 9D uses the same boundary to set exact integer armor/structure pairs while preserving total durability. It reconstructs layer exhaustion, lethal overflow, damaging-hit counts, overkill, and remaining layers from immutable events and final state after simulation. These values are analysis-only and do not add events, telemetry fields, RNG draws, or authoritative identity.

Stage 9E clones the Medium chassis snapshot and changes only `relativeSpeed` and `relativeTurnRate`; armor, structure, radius, heat, cooling, capacity, loadout, arena, and AI remain independently controlled. A read-only counter samples ticks with an active navigation objective. Defensive analysis uses finalized incoming actual damage and opponent hit telemetry without changing gameplay state or event contracts.

Stage 9F reuses that controlled body with Medium turn fixed, varies only Light/Assault speed and native-ratio total durability, and retains the same read-only movement exposure sampling. Interaction contrasts and marginal durability calculations are reporting-only and excluded from gameplay identity.

Stage 10A stores `armorSections` as four authoritative pools (`FRONT`, `RIGHT`, `REAR`, `LEFT`) on each combatant. Chassis definitions retain one total-armor content value; initialization distributes it through the authoritative 40/20/20/20 rules configuration. A pure classifier uses the vector from defender impact position to immutable attack origin, transformed by impact-time defender facing. Half-open sectors are FRONT [-45°,45°), LEFT [45°,135°), REAR [135°,180°) plus [-180°,-135°), and RIGHT [-135°,-45°). Positive world angles are counter-clockwise. Damage consumes only the selected pool, then shared structure. Snapshots clone all sections; event and telemetry consumers receive copied facing values. AI modules neither import nor inspect facing armor.

The architecture preserves extension points for AI target memory and full telemetry. Attacks/projectiles, heat, weapon instances/groups, simultaneous elimination metadata, and placement are implemented.

Not implemented:

- Balanced range control, movement-objective generation, and autonomous group firing
- Telemetry aggregation and outlier detection
- Headless batch execution and reports
- Renderer and replay viewer
- Livestream/platform integration or product systems
### Stage 10E reverse locomotion experiment

Stage 10E is outside the authoritative match pipeline. Its executor separates actual chassis facing from reverse travel heading and applies production turn limits, radius-aware static clearance, arena bounds, live separation, firing, and damage. Candidate headings are deterministic and restricted to the reverse hemisphere. Existing navigation remains sufficient for geometric route discovery, but production reverse would require reverse-aware path execution or a small bounded local-clearance layer plus explicit movement mode/state. Existing production callers and replay identity are unchanged.

Stage 10F adds only experiment-local objective generation. `CENTER` requests the defender's observed current position; `ANGULAR` requests a point 30 degrees around the defender's current observed bearing; `INTERCEPT` adds bounded lead from current observed defender velocity. Both flank directions are explicit, production navigation executes attacker objectives, and controller decisions consume no RNG. Production AI remains facing/reverse/angular unaware.

Stage 10G keeps the production pipeline isolated and adds an experiment-owned frozen-arc lifecycle. An arc snapshots defender position/facing, creates four radius-15 world points at 45-degree increments, and persists a point across tactical ticks. It restarts only after completion, path/geometry invalidity, 20-unit defender displacement, or 300 no-progress ticks. These values are experiment schema, not gameplay configuration.

Stage 10H adds a separate construction phase: twelve 15-degree candidates are tested for attacker-radius legality, direct clearance, and `findPath` connectivity from the previously accepted point. The resulting longest deterministic forward subsequence is frozen and submitted one waypoint at a time through ordinary navigation. Construction, execution, and facing outcomes have separate report categories and remain outside match identity.

### Stage 10I facing-aware policy experiment

Stage 10I remains under `src/experiments`. A pure policy receives copied own capability/state and currently perceived target geometry—not combatant references, enemy armor health, names, classes, IDs, or hidden state. It chooses `ENGAGE_FRONTALLY`, `ANGULAR_ATTACK`, `FACING_DEFENSE`, or `RECOVER_REASSESS`. Angular mode freezes at most four points from the Stage 10H route and regenerates only on predeclared staleness. Facing defense delegates signed travel to Stage 10E. Production navigation, firing, heat, attack, and damage remain authoritative; no production caller imports the experiment.

Stage 10J adds an optional frozen observation callback to that experiment. The callback copies positions, velocities, facing, LOS, route/navigation diagnostics, and reverse results after movement and cannot affect decisions. Separate analysis reconstructs contiguous defense episodes and counterfactual required turn rates. It identified a Stage 10I reporting-attribution mismatch rather than a physical defense failure; gameplay and experimental execution are untouched.

Stage 10K places corrected attribution in a separate analyzer. `TacticalRoles` owns explicit angular-attacker, facing-defender, and observed-opponent indices derived from actual mode duration. Defender classifications read only defender observations; angular route statistics read only angular-owner state. This remains outside production gameplay and replay identity.

Stage 10L adds an optional experiment-only defense-model selector to the Stage 10I harness. `CURRENT_STAGE10E` keeps independent target-facing plus signed reverse translation. `ORDINARY_MOVEMENT_COUPLED` delegates closing and facing to production navigation. `TURN_LIMITED_TRANSLATION_COUPLED` delegates a target-opposed travel objective to production navigation, coupling forward travel heading and facing under the unchanged chassis turn limit. The selector has no production caller; observers calculate presentation, angular demand, and movement/facing relationships from copied samples.

Stage 10M adds `PHYSICALLY_CONSTRAINED_FACING_DEFENSE` only to that experiment selector. It uses stationary turn-limited recovery whenever presentation error exceeds half one tick of available turn, permits bounded Stage 10E backpedal only while aligned, and enters a 30-tick production-navigation reposition after 30 consecutive rejected backpedal attempts. Repositioning therefore couples travel and facing; recovery sacrifices translation. The state and copied observation label are not part of production match state or replay identity.

Stage 10N adds an optional experiment-only route source. The control retains Stage 10I's first four prevalidated waypoints and normal regeneration. The preconstructed source freezes the complete Stage 10H path-valid defender-relative sequence and suppresses moving-center, target-rotation, and age regeneration; invalidity and no-progress safeguards remain. Every waypoint still goes through `setMovementObjective`, pathfinding, turning, movement, and collision checks.

Stage 10O adds an experiment-only recovery selector. Current and opportunity-accounted modes execute the frozen Stage 10M controller identically; the latter makes forfeited fixed-tick translation explicit. The coupled-only mode never invokes `stepExperimentalReverse` for facing correction and submits only a target-opposed objective through production navigation, making orientation follow ordinary travel coupling. Paired seeds isolate recovery authority.

Stage 10P adds a fourth experiment-only selector. `SHARED_TURN_TRANSLATION_AUTHORITY` computes one normalized fixed-tick budget: `rotationFraction = min(1, |facingError| / availableTurn)` and `translationFraction = 1 - rotationFraction`. Existing chassis turn rate and speed convert those fractions to physical rotation and bounded reverse displacement; collision checks remain authoritative. A defender-minimized challenge qualification records whether the frozen route was constructed, path-valid, and contained at least three intended waypoints. The historical realized-interaction validity gate remains alongside it. Neither controller nor observer is reachable from production AI.

Stage 10Q leaves that selector unchanged and adds only an optional experiment-route radius to the Stage 10H constructor. Omitted radius retains the historical 15-unit route exactly. The analyzer joins attacker angular motion, defender facing, shared-budget samples, and copied event facts only on concurrent experimental ticks. Requested, constructed/path-valid, challenge-qualified, and delivered-demand status are separate. Production callers do not provide the radius or event observer.

Stage 10R adds no controller. Its analyzer invokes the unchanged Stage 10Q and Stage 10I executions, verifies event/state/RNG identity, and derives radial/tangential velocity, radius-band residence, turn-limited intervals, waypoint/route progress, frozen-center displacement, tactical exits, and sustained angular thresholds from copied observations. Its schema and hashes remain outside production identity.

## Approved next production boundary

The Combat Baseline v0.1 decision assigns tactical-mode selection to a generic Balanced policy, translation-objective generation to positioning, path legality to navigation, and finite facing/translation resolution to movement. Combat remains a downstream consumer of resolved geometry. Production integration must not import Stage 10 controllers: only their generic concepts may be reimplemented behind these ownership boundaries. Perception supplies copied target facing subject to existing LOS/memory rules; experiment observers and live opponent state are forbidden policy inputs.

Certification preserves those ownership boundaries. Movement now records insufficient progress only when an executable translation step was meaningfully expected. Translation deliberately forfeited to tactical facing, and a facing-directed step rejected while the underlying navigation segment remains valid, are physical shared-authority costs rather than evidence that replanning can repair the route. Collision rejection remains authoritative; only the progress/replan diagnosis changed. Certification observers live under `diagnostics`, copy state, consume zero RNG, and never feed decisions.

Stage 11A adds a one-way presentation boundary: authoritative `MatchState` and events are copied into frozen `render-snapshot-v1`/render-event records, serialized by a small sandbox host, and consumed by a browser Canvas client. Interpolation, camera state, effects, selection, and playback wall-clock controls exist only on the presentation side. The browser never imports or receives mutation-capable simulation state. The same frame contract can later be supplied by live local simulation, recorded replay data, or a remote spectator transport.

Stage 11B realizes that source seam. `SandboxMatchHost` exposes the same immutable frame shape from a LIVE source (authoritative stepping plus copied capture) or a REPLAY source (`render-replay-v1` copied frames with no simulation). Directional asset descriptors, PNG validation, discrete facing selection, anchors, and presentation scale live under `src/presentation`; production simulation does not import them. Replay JSON contains presentation-safe copies and identity metadata, never mutable `MatchState`.

Stage 11C adds a presentation-only `ReplayIndex`: strictly ordered ticks are binary searched for nearest-frame seeking, while a compact destruction-marker list avoids per-frame scans during normal playback. Seeks replace the renderer's previous/current pair and rebuild a bounded recorded-event effect window. Camera follow derives pan only from the currently rendered copied snapshot. None of these outputs flow back to simulation.

Stage 11D adds a second renderer over that unchanged boundary. Pure oblique projection maps simulation X/Y to a cosmetic ground plane; camera-relative sprite selection and stable painter depth are presentation calculations. Obstacle prisms retain authoritative base footprints but their visual height has no collision, LOS, or elevation meaning. Tactical and 2.5D views share LIVE/REPLAY frames and events.

Stage 11A.5 adds a separate one-way diagnostic observer under `src/diagnostics`. It initializes and steps the ordinary standard match, copies post-step ecology evidence, and finalizes through the ordinary headless result. Aggregate/report code receives copied results only; production AI, events, telemetry schemas, replay identity, and rendering remain independent of the observer.

Stage 12A adds explicit experiment-only match configurations under `src/experiments`. The baseline delegates to the standard configuration unchanged; intervention cells copy embedded weapon definitions or arena spawns before initialization. A post-step observer derives pacing and attacker-owned maneuver evidence without changing production entry points, events, telemetry schemas, or RNG. Default headless and sandbox flows cannot select these variants.

Stage 12B reads activation geometry through the existing LOS helper and pure weapon-group evaluator, then records authoritative event facts as they are emitted. It deliberately separates hard reach, LOS, legal eligibility, selected targets, firing, hits, positive damage, and elimination. The observer never creates firing intents or resolves combat.

Stage 12C derives an immutable attribution report from authoritative attacks/events after normal simulation. Opening membership is based on launch tick, while damage resolution is joined by attack ID. Exact tick/sequence order, armor facing, armor/structure application, and lethal ownership remain authoritative facts; the observer performs no combat calculation and consumes no RNG.

Stage 13A lives exclusively under `src/experiments`. Its immutable mobility state adds current forward speed, while explicit fixture commands are resolved through production chassis ceilings, shared-authority math, and radius-aware segment clearance. No production orchestration imports the module; the runner and tests are its only entry points.

### Implemented production-facing boundary

`ai/balanced-tactics.ts` owns pure tactical selection and stable angular candidates from copied perception. `ai/balanced-positioning.ts` converts the committed tactical objective into an ordinary navigation request. Navigation continues to own paths and clearance. `arena/movement.ts` resolves optional facing intent and forward translation through finite shared authority. `core/step-match.ts` invokes tactical evaluation on the established AI schedule before positioning and fire-control gathering. Reporting samples copied post-step state and never feeds results back into simulation. Production runtime has no dependency on Stage 10 experiment modules.
Stage 13B adds a narrow movement-step injection seam. `stepMatch` always supplies existing `stepMovement`; only the experiment runner supplies the Stage 13B adapter. The adapter reads ordinary waypoints and copied facing intent, holds persistent speed outside production state, and delegates route regeneration to existing pathfinding. Production modules import neither Stage 13A nor Stage 13B.
Stage 13C constructs one copied `MatchConfiguration` whose experimental arena ID/version/hash are internally consistent while simulator/rules identities remain unchanged. Both production and experimental movement cells consume the same arena through ordinary LOS, pathfinding, collision, and rendering-safe state contracts. Default configuration cannot select it.
Stage 13D extends the copied presentation-source boundary with sandbox-only arena/mobility selection. Experimental execution uses the Stage 13C configuration and Stage 13B movement seam; snapshots copy arena spawns and movement/navigation diagnostics, and no renderer data returns to simulation.
