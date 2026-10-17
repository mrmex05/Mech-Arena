# Stage 12A — Combat Pacing & Tactical Opportunity Experiment

## Status and question

Stage 12A is an experimental, non-authoritative diagnosis of whether opening lethality and exposure prevent the certified tactical system from producing observable maneuver. It does not approve a balance change. Production identities, the certified configuration, and `combat-baseline-v0.1` remain unchanged.

**Determination: MIXED.** More survival time produces substantially more physically measured angular maneuvers and repositioning, so pacing is limiting opportunity. It does not remove the locomotion/policy limitation: Light still loses early frequently and converts few angular attempts into meaningful angular movement, while Medium and Heavy never enter the current capability-gated angular mode in this cohort.

## Method

All cells used seeds `0000000000000000` through `0000000000000027` (40 seeds), preceded by a five-seed pilot. Each cell retained the standard eight-combatant composition (two of each benchmark build). The cohort contains 120 measured matches plus 15 pilot matches. Each 40-seed cell was run independently twice and produced an identical analysis hash.

| Variant | Isolated control |
|---|---|
| BASELINE | Certified production configuration, unchanged |
| HALF_DAMAGE | Copied experiment configurations set every weapon's effective damage to 50%; ranges, cooldowns, accuracy, heat, movement, AI, arena, and match timing are unchanged |
| WIDE_SEPARATION | Eight experiment-only perimeter spawns have a 40-world-unit minimum neighbor separation; production obstacles and all combat rules are unchanged |

A target-concentration cell was omitted. The repository has no clean control independent of production target selection; adding one would either rewrite targeting or impose artificial assignments and would not isolate FFA ecology honestly. The wide-spawn cell is paired by seed but not a strict paired counterfactual after changed geometry causes trajectories and RNG-consuming combat opportunities to diverge.

## Metric definitions

- Early elimination: survival below five active seconds.
- Tactical decision: one tactical-mode transition, target switch, or tactical reassessment. Rates use live time.
- Meaningful angular maneuver: an attacker-owned `ANGULAR_POSITIONING` episode lasting at least 15 ticks, moving at least 2 world units, and changing target-relative bearing by at least 22.5 degrees.
- Repositioning: an `ANGULAR_POSITIONING` episode lasting at least 15 ticks with at least 3 world units of displacement.
- Disengagement: a facing-preservation/retreat episode lasting at least 15 ticks and ending at least 3 world units farther from the selected target.
- Side/rear exposure: selected-target-relative presentation outside FRONT. It is context only and is not counted as successful flanking; Stage 10J/10K attacker ownership remains required.
- Translating, turning, and idle shares are per-live-tick observations. They distinguish motion from merely surviving longer.

## Results

| Variant | Mean match | First damage | First elimination | Meaningful angular | Repositions | Disengagements |
|---|---:|---:|---:|---:|---:|---:|
| BASELINE | 26.98 s | 0.25 s | 0.76 s | 13 | 60 | 39 |
| HALF_DAMAGE | 42.17 s | 0.25 s | 3.20 s | 71 | 188 | 75 |
| WIDE_SEPARATION | 25.05 s | 0.25 s | 1.39 s | 50 | 122 | 21 |

Half damage increased mean duration 56.3%, delayed the first elimination by 2.44 seconds, increased meaningful angular maneuvers by 58, and increased repositionings by 128. This is more than arbitrary travel: the angular measure requires a sustained production tactical episode, physical displacement, and attacker-owned bearing change. The opening shot still occurred at 0.25 seconds, so reduced lethality changed survival after exposure rather than contact timing.

Wide separation did not delay first damage, demonstrating that initial LOS/range exposure remains broad in Solaris. It delayed first elimination by 0.64 seconds and increased angular/reposition evidence, but shortened mean match duration slightly. Geometry therefore changes who can develop motion, not simply total fight length.

### Per-build survival and opportunity

| Variant/build | Wins / 80 | Mean / median survival | <5 s | Decisions/live min | Meaningful angular / attempts | Repositions |
|---|---:|---:|---:|---:|---:|---:|
| Baseline Assault | 29 | 23.76 / 22.65 s | 1.25% | 115.04 | 9 / 65 | 35 |
| Baseline Heavy | 4 | 10.45 / 8.63 s | 17.50% | 133.27 | 0 / 0 | 0 |
| Baseline Light | 0 | 3.32 / 0.63 s | 72.50% | 134.87 | 4 / 33 | 25 |
| Baseline Medium | 5 | 8.90 / 6.25 s | 41.25% | 117.29 | 0 / 0 | 0 |
| Half damage Assault | 32 | 38.80 / 40.93 s | 0% | 144.90 | 64 / 176 | 129 |
| Half damage Heavy | 3 | 22.62 / 20.62 s | 0% | 179.54 | 0 / 0 | 0 |
| Half damage Light | 0 | 9.23 / 5.57 s | 50.00% | 116.66 | 7 / 106 | 59 |
| Half damage Medium | 4 | 16.50 / 12.44 s | 1.25% | 154.06 | 0 / 0 | 0 |
| Wide separation Assault | 26 | 20.12 / 18.88 s | 1.25% | 102.75 | 36 / 87 | 56 |
| Wide separation Heavy | 6 | 13.79 / 10.25 s | 13.75% | 117.48 | 0 / 0 | 0 |
| Wide separation Light | 3 | 5.32 / 2.25 s | 58.75% | 106.25 | 14 / 80 | 66 |
| Wide separation Medium | 5 | 8.68 / 6.58 s | 36.25% | 128.62 | 0 / 0 | 0 |

Small-sample wins are exploratory. Assault remained dominant in all variants (29, 32, and 26 wins out of 40 matches), so extra time alone did not erase benchmark asymmetry. Light gained survival and maneuver opportunity but retained high early elimination and low angular conversion. Half damage reduced damage/live-second as expected, while weapon activity, heat, target switching, concurrency, translation/turning shares, route changes, presentation, and per-match evidence are retained in the JSON artifact.

## Interpretation

**Measured:** Lower effective damage increased survival and sustained attacker-owned angular motion. Wider separation also increased angular motion and produced three Light wins, but did not reduce time to first damage. Assault continued to dominate. Medium and Heavy had no production angular-mode attempts because the existing generic capability policy did not select that mode for them.

**Supported:** Opening lethality suppresses tactical opportunity, especially for Light. Arena exposure also matters, but spawn distance alone does not remove immediate contact. Longer life is necessary but not sufficient: Light's attempt-to-meaningful-maneuver conversion remained low, and Assault captured most of the added half-damage angular activity.

**Not established:** No production damage multiplier, spawn layout, target policy, desired win rate, or chassis adjustment is approved. Forty seeds per cell cannot establish balance targets. Side/rear presentation does not prove flanking. The experiment does not isolate a preferred combined pacing/arena intervention.

## Representative evidence and visual limitation

Metric-selected seeds:

- Baseline opening elimination: `0000000000000000` (earliest first elimination).
- Baseline high-maneuver control: `0000000000000004`.
- Half-damage engagement: `0000000000000006` (highest measured maneuver score).
- Wide-separation engagement: `000000000000001e` (highest measured maneuver score).

The Stage 11 presentation recorder accepts the certified standard configuration only. The baseline seeds can be watched in 2D Tactical or 2.5D Arena, but experimental cells cannot be loaded without changing the replay-capture interface. Stage 12A did not expand presentation/replay semantics; visual comparison of the two experimental cells is therefore deferred, and conclusions use deterministic telemetry rather than fabricated visual inspection.

## Determinism, limitations, and next stage

The exact certified 100-seed hash reproduced as `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`. Analysis/repeat hashes are:

- BASELINE: `cd7f3231adde26648248ab039baf67a4db0751d2d0ab3052244329e29d4a4667`
- HALF_DAMAGE: `d3d20204376028ce0acecf396d9b971f1e723b44623294c6c0c1cde6c3df1fba`
- WIDE_SEPARATION: `37262f5fa3ee99256ba80c484b191fc907a63b78083c238d7eb842f716f99966`

Observers copy state/events, consume no RNG, and do not feed decisions. Experimental configurations remain explicit and unreachable from default production entry points. The bounded run processed about 209 matches/minute during the measured primary cohorts.

Recommended next bounded stage: a controlled **opening-exposure geometry diagnosis**, not a balance pass. Measure why time-to-first-damage remains 0.25 seconds under wider separation (LOS lanes, weapon range, and spawn adjacency), and pair it with a narrowly designed survival-opportunity control. Do not stack damage, spawn, targeting, or movement changes until each causal contribution is understood.
