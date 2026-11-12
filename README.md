# Garage Gaming Live Mech Combat Simulator v0.1

Stage 6B connects the generic Balanced target brain to deterministic loadout-derived positioning and autonomous per-group fire control. Scripted, autonomous, and no-fire input modes remain explicit.

Stage 7A established observational telemetry: authoritative events feed discrete facts and one post-resolution sample per tick feeds heat, motion, range, and dogpile exposure. Stage 7B advances that observational contract to `telemetry-v2` with no-target duration metrics and adds headless batch/reporting tools. Telemetry remains excluded from the authoritative gameplay snapshot and match identity.

Stage 7B provides `npm run benchmark -- <count> <start-seed> [output-prefix]` for CPU-speed sequential autonomous batches, deterministic seed series, JSON/text reports, aggregate comparisons, replay manifests, and separate performance metadata. The committed 100-match report is historical pre-tuning evidence, not design authority.

Stage 8A adds the provisional deterministic `arena-spawns-v1` search policy. An operational Balanced combatant with no target, no usable memory, and living enemies patrols validated public arena spawn positions in stable order through existing navigation until ordinary LOS perception reacquires a scored target. Search consumes zero RNG and never reads hidden enemy state. The Stage 7B report remains the historical pre-search control; `benchmarks/stage8a-search-100.*` is the controlled post-change evidence.

Stage 8B validates the unchanged Stage 8A simulator across 1,000 consecutive seeds. The committed `benchmarks/stage8b-validation-1000.*` evidence reproduces the Stage 8A 100-seed prefix and a full independent rerun, while adding reporting-only build×spawn, detailed search, duration, heat, targeting, weapon, movement, and outlier analysis. It does not change gameplay identity or tuning.

Stage 8C diagnoses the single Stage 8B timeout without changing gameplay. Read-only traces show both survivors stop just inside the configured waypoint tolerance before radius-expanded obstacle corners; the following segment is valid only from the exact corner, physical movement rejects it, and each replan regenerates the same route. Evidence and successful controls are preserved under `benchmarks/stage8c-timeout-diagnostic.*`.

Stage 8D corrects that path-execution mismatch without changing waypoint tolerance or path geometry. A non-final waypoint may be accepted within ordinary tolerance only when the segment from the mech's actual position to the following waypoint is radius-clear; otherwise it continues toward the clearance waypoint. The former timeout seed now finishes in combat, and the committed `benchmarks/stage8d-corner-correction-1000.*` validation contains no timeout across the same 1,000 seeds.

Stage 8E adds a separate read-only movement diagnostic over that exact cohort. It attributes blocked intervals, normalizes them by live and movement-commanded exposure, and preserves the Stage 8D gameplay batch hash. The evidence is stored in `benchmarks/stage8e-movement-diagnostic-1000.*`; it does not change gameplay versions or tuning.

Stage 9A adds a non-production deterministic experiment harness and causal-analysis report. It reuses the authoritative simulator for the unchanged 1,000-match control, four 250-seed mirror FFAs, and spawn-filtered/swapped 1v1 matchups. The evidence in `benchmarks/stage9a-combat-analysis.*` is diagnostic only: it measures matchup, spawn, thermal, weapon, engagement-envelope, and survival-opportunity associations without changing gameplay or approving balance changes.

Stage 9B adds a diagnostic 4×4 chassis-body × benchmark-loadout factorial. Sixteen opt-in specimens face the same four original-build controls across three spawn relationships and both orientations. Body-owned thermal, movement, radius, and durability values remain intact; weapon heat and the complete equipment/group package follow the loadout. The report is evidence, not production content or permission to tune.

Stage 9C adds a non-production durability intervention across all four bodies, all four native armor/structure packages, and all four loadouts. Its 64-cell, 4,608-duel experiment changes only armor and structure and preserves the Stage 8D control hash. Durability accounts for most of the Stage 9B body gradient in these duels, while smaller non-durability and loadout interactions remain; this is causal evidence, not a balance prescription.

Stage 9D holds total durability fixed at 50, 100, 150, or 200 while testing 30/70, 50/50, production 70/30, and 90/10 armor/structure distributions across every body and loadout. Its 256-cell, 6,144-duel evidence finds ratio effects far smaller than Stage 9C's total-durability effect. The experiment does not approve a production ratio.

Stage 9E holds Medium durability, thermal properties, capacity, and radius fixed while independently crossing the four production speed and turn levels with every loadout. Its 4,608-duel evidence finds speed materially improves envelope control, enemy hit avoidance, and outcomes, while turn rate has little independent effect under the current abstraction. No mobility or accuracy tuning is approved.

Stage 9F crosses Light versus Assault speed with 50/100/150/200 native-ratio durability on the same controlled Medium body and all four loadouts. Its 2,304-duel evidence finds speed's positioning and hit-avoidance benefits persist, but do not disproportionately extend low-durability survival; durability remains dominant and speed interactions are loadout/spawn dependent.

Stage 10A replaces the single runtime armor pool with deterministic FRONT/LEFT/RIGHT/REAR armor feeding shared structure. Existing total armor is conserved through a provisional generic 40/20/20/20 distribution. Facing is classified from immutable attack origin and defender pose at impact; Balanced AI remains facing-unaware. Stage 9 reports remain historical pre-facing evidence.

Stage 10B is diagnostic only. A non-production controller drives defender-relative front/side/rear objectives through production navigation and combat. Across 432 controlled runs, meaningful flank positions occurred in 54.6%; static defenders permitted 91.7%, while a non-facing-aware closing objective reduced this to 17.6% and eliminated observed rear entry. This is capability evidence, not an approved AI or balance change.

Stage 10C isolates defender orientation without changing production behavior. Closing aligns movement and body heading toward the attacker and holds median front-angle error to 0.042 radians; lateral objectives present side armor, while retreat rotates the body almost exactly away from the attacker and exposes the rear. Current locomotion cannot translate away while maintaining front presentation because velocity is tied to facing.

Stage 10D evaluates reverse translation offline only. An experimental defender faces the attacker with production turn limits while translating backward through production bounds/static-clearance checks. Reverse preserved front presentation and reduced flanking, but no tested Assault-speed ratio maintained separation from the faster Light; obstacle-backed runs frequently rejected movement. No production reverse capability is implemented.

Stage 10E remains diagnostic and tests a minimum reverse-aware execution contract: desired chassis facing is independent from a signed reverse travel request, and blocked direct backsteps try a stable bounded set of clearance-checked headings no more than 60 degrees from directly backward. The 216-run report covers open, obstacle-adjacent, and boundary-adjacent relationships at 0/25/40/50 percent reverse speed. It does not enable reverse locomotion or facing-aware AI in production.

Stage 10F compares the existing center-chasing control with diagnostic angular and current-velocity intercept objectives against the unchanged Stage 10E reverse executor. Across 576 controlled runs, the simple experimental controllers generated some angular motion but no meaningful flanks and were frequently stalled by moving-objective geometry; this negative result points to further controller research rather than production reverse integration.

Stage 10G freezes four 45-degree world-space arc waypoints around the defender's observed pose and retains each objective until arrival or bounded invalidation. Stalled ticks fall substantially versus Stage 10F, but positive-reverse arcs are frequently invalidated by arena legality as the defender moves toward terrain. The controller does not yet execute reliably enough to support tactical conclusions or production integration.

Stage 10H prevalidates 15-degree angular candidates and every connection with existing radius geometry and production pathfinding before freezing a route. All static-open routes construct; Light completes every route while Assault completes one of six within the fixed window. Moving-defender routes execute in 60 of 64 runs but create no sustained flank, providing the first clean separation between valid route execution and defender counter-movement.

Stage 10I is an opt-in experiment that applies one capability-driven facing-aware policy to both duel participants. It selects frontal engagement, a short prevalidated angular route, bounded Stage 10E facing defense, or recovery from copied own/perceived geometry only. The bounded report demonstrates capability-dependent choices without enabling the policy in production Balanced AI.

Stage 10J diagnoses Stage 10I observationally. Per-tick presentation and turn-authority traces show the explicit defender remained FRONT throughout every sampled facing-defense episode; Stage 10I's apparent defender-loss result came from attributing the first participant's own facing streak to the defender. Production and Stage 10I behavior remain unchanged pending a bounded diagnostic-classification correction.

Stage 10K corrects only that experimental ownership attribution. Tactical roles now derive from actual `ANGULAR_ATTACK` and `FACING_DEFENSE` mode ownership, while the historical Stage 10I artifact remains unchanged. The identical 160-duel rerun reports no genuine defender presentation loss and preserves production identity.

This repository contains the headless deterministic combat simulator used to answer whether eight autonomous mechs can produce readable, varied, tactically coherent, and entertaining free-for-all battles. It is not the livestream product and has no renderer.

## Current milestone

The implemented simulator now includes the generic Balanced target brain, loadout-derived positioning, autonomous group fire control, deterministic search/reacquisition, observational telemetry, and headless batch reporting. General balance tuning and broader product/presentation systems remain outside the current milestone.

The provisional arena is 120 by 90 centered world units with five axis-aligned rectangular blockers and eight validated perimeter spawns. Obstacle-edge or corner tangency blocks LOS within the centralized geometry tolerance. LOS considers static obstacles only; live mechs do not block it.

The permanent repository is `D:\GarageGamingLive\mech-combat-simulator`.

## Project documentation

- [Build Bible](docs/BUILD_BIBLE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decision log](docs/DECISION_LOG.md)
- [Feature registry](docs/FEATURE_REGISTRY.md)
- [Contributor workflow](docs/CONTRIBUTOR_WORKFLOW.md)
- [Test and determinism contract](docs/TEST_AND_DETERMINISM.md)
- [Combat Baseline v0.1 movement/facing decision](docs/COMBAT_BASELINE_V01_DECISION.md)
- [Combat Baseline v0.1 production integration plan](docs/COMBAT_BASELINE_V01_INTEGRATION_PLAN.md)
- [Stage 11A renderer foundation](docs/STAGE11A_RENDERER_FOUNDATION.md)
- [Stage 11B asset and replay foundation](docs/STAGE11B_RENDERER_ASSET_REPLAY_FOUNDATION.md)
- [Stage 11C replay timeline and visual inspection](docs/STAGE11C_REPLAY_TIMELINE_VISUAL_INSPECTION.md)
- [Art handoff](docs/ART_HANDOFF.md)
- [Task handoffs](docs/handoffs/README.md)

## Commands

Requires Node.js 24.

```text
npm run typecheck
npm run build
npm test
npm run test:determinism
npm run test:math-random
npm run analyze:stage9a
npm run analyze:stage9b
npm run analyze:stage9c
npm run analyze:stage9d
npm run analyze:stage9e
npm run analyze:stage9f
npm run analyze:stage10a
npm run analyze:stage10b
npm run analyze:stage10c
npm run analyze:stage10d
npm run analyze:stage10e
npm run analyze:stage10f
npm run analyze:stage10g
npm run analyze:stage10h
npm run analyze:stage10i
npm run analyze:stage10j
npm run analyze:stage10k
npm run analyze:stage10l
npm run analyze:stage10m
npm run analyze:stage10n
npm run analyze:stage10o
npm run analyze:stage10p
npm run analyze:stage10q
npm run analyze:stage10r
```

Stage 10R is the final diagnostic-only movement/facing evidence package. It replays the frozen Stage 10Q cells and measures radial/tangential motion, radius maintenance, turn demand, waypoint progress, frozen-route-center displacement, tactical exits, and sustained angular-rate thresholds. It does not add an orbit controller or change production gameplay.

The Stage 10 movement/facing research program is now closed. The Combat Baseline v0.1 decision freezes the approved contract, and its bounded production integration plan defines the next authorized implementation stage.

## Combat Baseline v0.1 production-facing integration

The frozen contract is certified under simulator identity `0.1.0-combat-baseline-v01` and rules identity `mech-rules-v0.1-combat-baseline-v01`. Balanced AI uses one generic deterministic policy with frontal engagement, reachable angular positioning, facing preservation, and recover/reassess modes. Target facing is copied through ordinary perception/memory; hidden live target state is not a policy input. Navigation still owns legal translation, while movement charges tactical facing correction and forward translation against one finite tick opportunity. No reverse, strafe, perfect orbit, flank modifier, pilot skill, or balance tuning was added.

Integration evidence is stored in `benchmarks/combat-baseline-v01-facing-integration.{json,txt}` and final certification evidence in `benchmarks/combat-baseline-v01-certification.{json,txt}`. Certification corrected one implementation defect: deliberate shared-authority facing cost and facing-directed static rejection were being treated as route-solvable blockage, producing false progress deficits and equivalent replans. The corrected 100-seed hash is `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`; the repeated 1,000-seed hash is `ea59769d9da96c7a3dbaad365d58213c8eb520a583d6d49deac369ae767af481`. The cohort produced 958 victories, 42 zero-survivor finishes, no timeout, no pathfinding failure, 30 changed-route useful replans, and zero equivalent replans. Historical Stage 8-10 artifacts remain unchanged.

## Visual combat sandbox

Run `npm run sandbox`, then open `http://127.0.0.1:4173`. The dependency-free Canvas sandbox watches a live authoritative match through copied `render-snapshot-v1` frames. It provides smooth visual interpolation, Solaris geometry, numbered facing markers, directional-armor inspection, combat effects, tactical/path debug overlays, camera controls, seed/restart controls, and fixed-tick playback speeds without granting presentation code gameplay authority.

Stage 11B adds separate 96×96 directional PNG assets and `render-replay-v1` input behind the same renderer frame contract. Run `npm run assets:validate` to inspect asset sets, or `npm run replay:record -- <16-hex-seed> <output.json>` to record a local presentation replay. Auto rendering falls back to Stage 11A primitives whenever art is absent or invalid.

The four development chassis sets now use the supplied placeholder idle rotations. `scripts/import-placeholder-mech-art.ps1` reproducibly maps the source compass names to the manifest convention, preserves transparency, applies one scale, and aligns every 2.5D billboard to a shared foot baseline. See `docs/PLACEHOLDER_MECH_ART_INTEGRATION.md`.

Stage 11C adds validated replay indexing, arbitrary recorded-frame/tick seeking, a draggable timeline, destruction markers, selected-combatant camera follow, and deterministic seek-safe effect rebuilding. These controls consume recorded presentation data only and do not rerun combat.

Stage 11D adds an optional dependency-free **2.5D Arena** view beside **2D Tactical**. Both consume the same LIVE/REPLAY copied frames; camera-relative upright sprites, cosmetic blocker prisms, depth ordering, orbit, and follow never alter simulation. See `docs/STAGE11D_2_5D_ARENA_FEASIBILITY.md`.

## Certified FFA ecology audit

Run `npm run audit:stage11a5` to reproduce the observational 1,000-seed audit and its independent repeat. The certified 100-seed control remains exact. Stage 11A.5 records build outcomes, physical/loadout differences, heat, directional presentation, mobility, target attention, FFA build interactions, and deterministic renderer replay seeds without changing gameplay. See `docs/STAGE11A5_FFA_ECOLOGY_AUDIT.md` and `benchmarks/stage11a5-ffa-ecology-audit.{json,txt}`.

## Stage 12A pacing experiment

Run `npm run analyze:stage12a` for the bounded 40-seed paired baseline, half-damage, and wide-separation diagnostic. Stage 12A is experiment-only: it reproduces the certified control before running explicit copied configurations and concludes that pacing and tactical/physical opportunity are both limiting. See `docs/STAGE12A_COMBAT_PACING_TACTICAL_OPPORTUNITY.md` and `benchmarks/stage12a-combat-pacing-tactical-opportunity.{json,txt}`.

Run `npm run audit:stage12b` for the paired opening-geometry audit. Stage 12B proves that 0.25 seconds is the exact first scheduled AI decision, not a reporting floor: both layouts retain legal LOS/range pairs and instant Medium Laser damage resolves on that tick. See `docs/STAGE12B_OPENING_ENGAGEMENT_GEOMETRY_AUDIT.md`.

Run `npm run audit:stage12c` for the paired opening-volley attribution audit. Stage 12C follows first-decision launches through resolution, separates physical launches from missile attacks, and retains exact ordered damage/elimination traces without changing gameplay. See `docs/STAGE12C_OPENING_VOLLEY_LETHALITY_AUDIT.md`.

Run `npm run experiment:stage13a` for the isolated physical-mobility fixtures. Stage 13A adds experiment-only persistent forward speed, acceleration, braking, stopping, and turn commitment while reusing production capability ceilings and clearance checks. It does not activate the model in production. See `docs/STAGE13A_EXPERIMENTAL_PHYSICAL_MOBILITY.md`.

## Deterministic replay contract

Given the same simulator/rules version, compatible Node runtime major, arena version, normalized combatant configuration, content version/hash, and 64-bit hexadecimal seed, the simulator must reproduce the same canonical gameplay event stream and canonical final state.

Gameplay randomness uses the project-owned `xoshiro128**-v1` generator with project-owned SplitMix64 seed expansion. RNG is injected explicitly. Authoritative code must never call `Math.random()`. Time is represented with integer ticks. Canonical JSON and SHA-256 hashes provide replay verification. This contract does not claim bit-identical behavior outside its declared runtime compatibility boundary.

## Dependency boundaries

- `domain` defines types and state shapes and does not depend on orchestration.
- `content` contains versioned definitions and configuration, not combat algorithms.
- `core` owns deterministic orchestration and mutable match state.
- `events` contains immutable copied facts with deterministic sequence numbers.
- Future telemetry may observe events and snapshots but must never mutate simulation state.
- Future reporting may format results but must never affect combat.
- Simulation must never depend on rendering, frame rate, camera, audio, livestream state, accounts, popularity, purchases, rarity, bounties, predictions, or human-versus-bot identity.
- Equipment is the general base concept. Weapons specialize equipment; equipment itself does not imply damage, accuracy, range, cooldown, attacks, or firing.

## Design authority status

- **LOCKED** requirements are mandatory structural behavior for v0.1.
- **PROVISIONAL** values are test configuration. Passing tests does not make them permanent and does not authorize redesigning or silently tuning them.
- **FUTURE** systems are architectural extension considerations only and must not be implemented in this milestone.

Deferred work includes the renderer, platform integrations, accounts, persistence, economy, pilot progression, support equipment, ammunition, component damage, teams, melee, indirect fire, advanced terrain, production content, and final balance.

Automated tests validate software behavior against the current authority. They are not permission to reinterpret the design or tune benchmark builds toward equal win rates.
Stage 13B connects unchanged Stage 13A mobility to copied production navigation and tactical facing intent through an opt-in movement-step seam. All 32 route/chassis fixtures completed, including Stage 8 clearance corners and genuine obstacle recovery; a paired 20-seed combat cohort had no timeout, path failure, or collision violation. Run `npm run experiment:stage13b`; see `docs/STAGE13B_EXPERIMENTAL_MOBILITY_NAVIGATION_INTEGRATION.md` and `benchmarks/stage13b-experimental-mobility-navigation-integration.{json,txt}`. Production mobility remains unchanged.
Stage 13C adds one opt-in 120×90 solid-terrain arena and runs a paired 2×2 arena/mobility comparison over 20 seeds per cell. All 28 largest-radius spawn routes connect; terrain reduced opening LOS/legal pairs and delayed early elimination without path failure or timeout. Run `npm run experiment:stage13c`; see `docs/STAGE13C_EXPERIMENTAL_TERRAIN_MOBILITY_ARENA.md` and `benchmarks/stage13c-experimental-terrain-mobility-arena.{json,txt}`. Neither arena nor mobility is production-approved.

Stage 13E adds a bounded opt-in A/B variant of the Stage 13C arena that moves only physical slots 03 and 07 to the center-facing sides of their existing screening buildings. Run `npm run experiment:stage13e`; see `docs/STAGE13E_INNER_SPAWN_PLACEMENT.md` and `benchmarks/stage13e-inner-spawn-placement.{json,txt}`. The original experiment and certified production baseline remain unchanged; the variant is not production-approved.

Stage 14A turns the existing sandbox into a coherent single-match spectator vertical slice: pre-match roster, presentation-only countdown, compact combatant status, elimination feed, winner/results overlay, replay, and same-seed restart. Run `npm run sandbox -- 0000000000000003`; see `docs/STAGE14A_VERTICAL_SLICE_PRESENTATION.md`. Presentation remains a read-only consumer of authoritative simulation state and events.

Stage 14B adds an event-prioritized automatic camera with bounded holds, active-cluster fallback, winner framing, replay-seek reset, and predictable manual override. Run `npm run sandbox -- 0000000000000003`; see `docs/STAGE14B_AUTOMATED_BROADCAST.md`.

Stage 15A adds a deterministic simulated-viewer FIFO queue and Continuous Demo lifecycle around the existing single-match host. It supports unattended fresh matches, reproducible seeds, pause/resume, both stop modes, roster mapping, and short in-memory history while preserving Manual mode. See `docs/STAGE15A_PARTICIPANT_QUEUE_CONTINUOUS_LOOP.md`.
Stage 13D exposes all four terrain/mobility experiment cells in the observational browser sandbox (`npm run sandbox`, then `http://127.0.0.1:4173/`); browser-only defaults do not alter production configuration.
