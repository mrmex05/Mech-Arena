# Stage 13B — Experimental Mobility & Navigation Integration

## Status and scope

Stage 13B integrates the unchanged Stage 13A physical-mobility equations and provisional acceleration/braking values with real Solaris paths, copied production navigation objectives, copied tactical facing intent, collision checks, and bounded replan semantics. The integration is explicit and opt-in. Production `stepMatch` still selects ordinary production movement, and no production configuration, identity, combat rule, AI decision, arena, or baseline tag changed.

This is an integration-reliability result, not a balance result and not approval to promote the model.

## Architecture and intent contract

`stepMatchWithMovement` is a narrow orchestration seam. Existing `stepMatch` delegates to it with existing `stepMovement`; only the Stage 13B runner supplies `stepStage13bExperimentalMovement`. Production runtime modules do not import Stage 13B.

The adapter keeps forward speed outside authoritative production state. It maps a valid current waypoint to desired travel heading and movement demand, while copied `facingIntentRadians` remains the facing-priority input. A waypoint requests the unchanged chassis maximum through Stage 13A acceleration/braking; no waypoint requests braking to zero. Static translation uses Stage 13A radius-aware checks. Prospective pairwise overlap rejects both moving proposals and clears experimental speed.

Final arrival uses production tolerance. A non-final clearance corner uses exact epsilon arrival only while its following segment is not radius-clear from the actual position. This preserves Stage 8D execution. Stage 13A's default `0.1` tolerance and all equations remain unchanged.

Deliberate braking and rotation-only ticks do not increment blockage. Only a geometrically invalid current segment accrues route-invalid progress; the existing pathfinder replans at the existing threshold. There is no silent production-movement fallback.

## Controlled route results

Eight route families ran for Light, Medium, Heavy, and Assault. All 32 combinations completed with zero overshoot, zero accepted collision violation, and maximum normalized authority `1.0`.

| Route | Light | Medium | Heavy | Assault | Physical blocks / replans |
|---|---:|---:|---:|---:|---:|
| Straight | 13.733 s | 17.233 s | 22.917 s | 34.433 s | 0 / 0 |
| Right angle | 8.400 s | 10.533 s | 14.083 s | 20.967 s | 0 / 0 |
| 180° reversal | 8.817 s | 9.500 s | 10.733 s | 13.133 s | 0 / 1 commanded change |
| Central detour | 14.700 s | 18.450 s | 24.683 s | 36.850 s | 0 / 0 |
| Narrow passage | 4.400 s | 5.600 s | 8.617 s | 12.750 s | 0 / 0 |
| Boundary approach | 7.733 s | 9.733 s | 12.917 s | 19.433 s | 0 / 0 |
| Obstacle recovery | 16.350 s | 20.517 s | 27.533 s | 41.167 s | 1 / 1 each |
| Close angular | 8.900 s | 11.283 s | 14.850 s | 22.350 s | 0 / 0 |

The deliberately stale direct obstacle route was rejected once for every chassis, cleared accumulated speed, replanned using ordinary radius-aware pathfinding, and completed. The ordinary central detour reproduced the Stage 8D clearance behavior without blockage.

## Stop–turn–accelerate behavior

The unchanged Stage 13A/shared-authority rule remains visible. Right-angle rotation-only intervals were 26, 33, 44, and 67 ticks from Light through Assault. Reversal totals were 53, 67, 89, and 134 ticks. Close-angular routes accumulated 82, 104, 139, and 211 ticks. These are deliberate opportunity costs, not obstacle blockage; Stage 13B did not tune them.

## Paired closed-loop cohort

Twenty consecutive seeds (`0000000000000000`–`0000000000000013`) ran in both modes. Arena, spawns, builds, tactics, targeting, weapons, and seed policy were held constant. Once movement differs, later geometry and decisions diverge; pairing establishes common initial conditions and policy code, not identical future intents.

| Metric | Production control | Experimental mobility |
|---|---:|---:|
| Combat victory / zero-survivor / timeout | 19 / 1 / 0 | 19 / 1 / 0 |
| Mean duration | 26.842 s | 28.417 s |
| Rotation-only ticks | 7,182 | 14,279 |
| Stop–turn episodes | 323 | 517 |
| Longest stop–turn | 94 ticks | 154 ticks |
| Deliberate braking ticks | unavailable | 53,452 |
| Legacy progress / physical rejection ticks | 38 | 214 |
| Facing-directed static rejections | unavailable | 214 |
| Route-invalid observations | 0 | 20 |
| Replans / path failures | 0 / 0 | 0 / 0 |
| Live-overlap rejections | 0 | 0 |
| Accepted collision violations | 0 | 0 |

Every experimental physical rejection occurred while the underlying waypoint segment remained route-clear: it was a facing-directed proposed step, not a pathfinder failure. The 20 transient invalid-route observations never reached replan threshold. No match deadlocked or timed out. Experimental mean duration was 5.87% longer; this small sample is not balance evidence.

## Defect found and bounded correction

The pilot exposed the Stage 8C geometry mismatch in the experimental adapter: Stage 13A's fixture-oriented `0.1` arrival tolerance could accept a clearance corner before its following segment was clear. The bounded correction added an optional command tolerance whose default remains `0.1`; Stage 13B supplies epsilon only for that non-final corner. This changes neither Stage 13A physics nor production navigation.

## Determinism and baseline evidence

- Fixture and repeat hash: `bbc252c9ca8f4ec3a4744cd4a9dc687279835f3d4ca85e8f5d46e090d9faa106`.
- Cohort analysis and repeat hash: `9f1caa84e06af2b6a77f84083748b3b57fff18b78c2b5c2a01150f851a89751c`.
- Certified production hash: `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.
- Experiment code adds no RNG or `Math.random`.
- Injected production movement reproduced production events, final state, telemetry, and RNG exactly.
- Production identities and `combat-baseline-v0.1` remain unchanged.

## Limitations and recommendation

Pairwise live separation is conservative rejection, not predictive local avoidance. Production has no persistent speed state, so its observer cannot expose comparable braking. Closed-loop future intents diverge. Twenty seeds establish bounded reliability, not rare-pathology or balance rates.

**Conditionally ready for bounded Stage 13C.** The model follows real paths, preserves Stage 8 corners, recovers from blocked geometry, respects shared authority, and completes bounded combat without timeout, path failure, overlap, or fallback. Stage 13C should remain opt-in, keep stop–turn cost and facing-directed rejections visible, and avoid physics tuning or balance conclusions.
