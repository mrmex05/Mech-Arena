# Stage 13A — Experimental Physical Mobility Foundation

## Status and purpose

Stage 13A implements a deterministic, opt-in physical-mobility model for controlled fixtures. It adds persistent forward speed, acceleration, braking, stopping distance, and physically limited direction changes without changing production movement, AI, navigation, combat, identities, or the certified baseline.

This is a technical feasibility result, not a mobility rebalance. It does not claim that acceleration solves the Stage 12 opening-lethality evidence. No combat cohort uses this model.

## Isolation architecture

`stage13a-physical-mobility.ts` is imported only by its experiment runner and tests. The production movement step remains unchanged. The adapter accepts copied fixture state and explicit objectives, uses the authoritative chassis maximum speed, turn-rate ceiling, collision radius, production shared-authority helper, and arena-clearance helpers, and returns a new immutable experimental state.

State per fixture unit:

- world position `(x, y)`;
- authoritative experimental facing in radians;
- non-negative current forward speed.

There is no lateral velocity, reverse velocity, teleportation, snap facing, acceleration RNG, or 3D physics.

## Movement contract and equations

At fixed `dt = 1/60` seconds:

1. Desired heading comes from the current explicit objective.
2. Rotation is bounded by `chassisTurnRate × dt`.
3. Existing shared authority resolves `rotationFraction + translationFraction = 1`.
4. The braking look-ahead is `stoppingDistance = speed² / (2 × braking)`.
5. The target speed is zero when no movement is commanded, when inside braking distance plus arrival tolerance, or when the remaining post-turn heading error exceeds 60°. Otherwise it is the unchanged chassis maximum speed.
6. Speed approaches the target by at most `acceleration × dt` or `braking × dt`.
7. Forward distance is bounded by current speed, remaining distance, and the shared translation fraction.
8. Existing radius-aware boundary/obstacle segment checks accept or reject the forward segment. Rejection leaves position unchanged and resets experimental forward speed to zero.

The combined measured authority never exceeded `1.0`. The model cannot instantaneously reverse velocity because speed is unsigned forward-only state and facing remains turn-rate limited. Near-zero arrival performs a deterministic full stop.

## Provisional chassis parameters

Maximum speed and turn rate are unchanged production capabilities. Only acceleration and braking are new experiment inputs.

| Chassis | Maximum speed | Acceleration | Braking | Rationale |
|---|---:|---:|---:|---|
| Light | 7.50 u/s | 15 u/s² | 18 u/s² | Rapid response and shortest time commitment |
| Medium | 6.00 u/s | 9 u/s² | 12 u/s² | Moderate response |
| Heavy | 4.50 u/s | 5 u/s² | 7 u/s² | Slower speed changes |
| Assault | 3.00 u/s | 2.5 u/s² | 3 u/s² | Longest acceleration and braking commitment |

These are bounded round-number diagnostic values. They are not production tuning decisions.

## Fixture set

Every chassis runs the same nine deterministic fixture definitions:

- straight acceleration from rest;
- straight braking from maximum speed;
- explicit stopping-distance measurement;
- 90-degree heading change from maximum speed;
- 180-degree heading reversal from maximum speed;
- three-waypoint route with tight turns and final arrival;
- direct obstacle approach;
- collision followed by one explicit recovery objective;
- four-point close-range angular route.

The fixture adapter is not tactical AI. It does not regenerate orbit points or bypass the pathfinder. Its explicit points isolate movement physics while the existing clearance helpers retain authority.

## Baseline versus experimental measurements

Production has no persistent forward-speed state: ordinary navigation reaches maximum speed on the first tick where translation is permitted and stops immediately when translation is absent. Experimental time to 80% speed and full-speed stopping are:

| Chassis | Production first max-speed opportunity | Experimental 80% speed | Stop time | Stop distance |
|---|---:|---:|---:|---:|
| Light | 0.017 s | 0.400 s | 0.417 s | 1.500 u |
| Medium | 0.017 s | 0.533 s | 0.500 s | 1.450 u |
| Heavy | 0.017 s | 0.733 s | 0.650 s | 1.409 u |
| Assault | 0.017 s | 0.967 s | 1.000 s | 1.475 u |

Discrete fixed-step stopping distances are slightly below the continuous `v²/(2b)` reference because speed is reduced before each translated step. No fixture overshot its accepted final waypoint.

Turn completion remains identical to the existing chassis turn ceiling:

| Chassis | 90° | 180° |
|---|---:|---:|
| Light | 0.433 s | 0.883 s |
| Medium | 0.550 s | 1.117 s |
| Heavy | 0.733 s | 1.483 s |
| Assault | 1.117 s | 2.233 s |

The experimental model traveled zero distance while more than 5° from its new heading. The ordinary production navigation reference without a tactical facing intent travels approximately 2.0–2.125 units during the late portion of the same turns because it immediately uses maximum speed once error falls under the existing 60° movement threshold.

This difference is not caused by altered turn rates. It follows from combining persistent speed/braking with the unchanged shared-authority rule: when facing error exceeds one tick of turn opportunity, `rotationFraction = 1` and translation opportunity is zero. Sharp changes therefore produce stop–turn–accelerate motion. This is physically consistent and deterministic, but potentially too conservative for eventual production use; Stage 13A does not retune the rule.

## Collision and navigation findings

All chassis:

- completed the three-waypoint arrival with zero terminal speed;
- rejected the obstacle segment exactly once and reset accumulated speed to zero;
- completed the explicit post-block recovery objective;
- completed all four close-angular waypoints;
- stayed within radius-aware arena bounds and obstacle clearance;
- produced no NaN, infinity, overshoot, or authority-budget violation.

Close-angular completion times were 12.000 seconds Light, 15.233 Medium, 20.317 Heavy, and 30.317 Assault. These differences express unchanged speed/turn capability plus the provisional acceleration model. They are not combat-performance claims.

Deliberate braking and rotation are not reported as physical blockage. The only blocked fixture tick is the actual rejected obstacle segment. Recovery is an explicit fixture command rather than an automatic production replan, so this stage does not claim production replan behavior is ready for acceleration state.

## Determinism and non-interference

- Every fixture trajectory repeated byte-for-byte under canonical hashing.
- Stage 13A consumes no RNG and contains no `Math.random`.
- The combined analysis and repeat hash is `9a1574daf40609d17cfcf033bb45dd4c7fdfb9cb413eabe89e32c303e326ff8f`.
- The certified production 100-seed hash remains `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.
- Production simulator/rules identities and `combat-baseline-v0.1` remain unchanged.

## Limitations

- Explicit fixture objectives do not model production tactical decision timing, target changes, or combat pressure.
- Intermediate waypoints use full stop-and-reacquire behavior rather than predictive corner blending.
- A rejected physical segment resets speed; richer contact response is deliberately out of scope.
- Live-combatant local avoidance is not integrated with persistent speed in this isolated model.
- The shared-authority formula creates strict stop-turn behavior for large heading errors.
- No evidence here establishes healthier FFA balance, improved Light survival, or a production parameter choice.

## Feasibility decision and next stage

**Technically viable, conditional on integration testing.** Persistent forward speed, deterministic acceleration/braking, finite stopping, heading continuity, and collision-safe recovery work across all four chassis without touching production. The experiment also exposes the principal integration risk: coupling persistent speed to the current shared-authority allocation may make route corners and tactical heading changes excessively stop-heavy.

Recommended Stage 13B: a bounded production-navigation integration experiment, still opt-in, that applies this unchanged physical model to existing authoritative paths and copied tactical facing/translation intents. Measure corner completion, local avoidance, replan semantics, stop-turn frequency, and route progress against matched production controls. Do not tune combat, chassis maxima, AI policy, or FFA outcomes in that stage.
